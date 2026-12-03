-- Flera fabriker per bolag (att göra 2026-11-26). Bolagets egna uppgifter i profilen är huvudfabriken; fler fabriker
-- läggs till under Företagsprofil med namn, ort, adress, produkter, kapacitet, ISO och EPD. Förfrågan når bolaget om
-- någon av fabrikerna har produkten inom radien (beslut 28 per fabrik). Bolaget svarar en gång per rad och väljer
-- vilken fabrik som levererar; avstånd, transport, CO2 och klimatnivå räknas från den fabriken. Filen kan köras flera gånger.

create table if not exists public.factories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  city text,
  address text,
  lat double precision,
  lng double precision,
  products text[] not null default '{}',
  capacity_week integer check (capacity_week is null or capacity_week >= 0),
  iso text[] not null default '{}',
  climate jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists factories_org on public.factories(org_id);
alter table public.factories enable row level security;
drop policy if exists factories_own on public.factories;
create policy factories_own on public.factories for all to authenticated
  using (org_id = app.my_org() or app.is_admin()) with check (org_id = app.my_org() or app.is_admin());
grant select, insert, update, delete on public.factories to authenticated;

-- Svaret anger vilken fabrik som levererar (tom = huvudfabriken) och sparar fabrikens namn och ort
alter table public.answers add column if not exists factory_id uuid references public.factories(id) on delete set null;
alter table public.answers add column if not exists site_name text;
alter table public.answers add column if not exists site_city text;
alter table public.answers add column if not exists epd_reg text;
alter table public.answers add column if not exists epd_link text;

-- Har bolaget produkten i någon fabrik?
create or replace function app.org_has_product(org uuid, prod text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.organizations o where o.id = org and prod = any(o.products))
      or exists(select 1 from public.factories f where f.org_id = org and prod = any(f.products))
$$;

-- Ligger någon av bolagets fabriker med produkten inom radien? (Utan koordinater räknas fabriken som inom, som tidigare.)
create or replace function app.org_in_range(org uuid, prod text, rlat double precision, rlng double precision, rad integer, pl boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.organizations o where o.id = org and prod = any(o.products)
                  and app.in_range(o.lat, o.lng, rlat, rlng, rad, pl))
      or exists(select 1 from public.factories f where f.org_id = org and prod = any(f.products)
                  and app.in_range(f.lat, f.lng, rlat, rlng, rad, pl))
$$;
grant execute on function app.org_has_product(uuid, text) to authenticated;
grant execute on function app.org_in_range(uuid, text, double precision, double precision, integer, boolean) to authenticated;

-- Fabriken i svaret måste tillhöra bolaget och ha produkten. Kontrollerad EPD gäller huvudfabrikens EPD;
-- svar från en annan fabrik märks inte så förrän EPD-kontrollen omfattar fabriker.
create or replace function public.mark_answer()
returns trigger language plpgsql security definer set search_path = '' as $$
declare w1 integer; w2 integer; prod text; fac record;
begin
  select r.first_week, r.last_week, rl.product into w1, w2, prod
  from public.request_lines rl join public.requests r on r.id = rl.request_id where rl.id = new.line_id;
  if new.factory_id is not null then
    select * into fac from public.factories where id = new.factory_id;
    if fac.id is null or fac.org_id <> new.factory_org_id then raise exception 'Fabriken tillhör inte bolaget'; end if;
    if not (prod = any(fac.products)) then raise exception 'Fabriken tillverkar inte produkten'; end if;
    new.site_name := fac.name; new.site_city := fac.city;
    new.epd_verified := false;
  else
    select o.name, o.city into new.site_name, new.site_city from public.organizations o where o.id = new.factory_org_id;
    new.epd_verified := coalesce(app.epd_verified(new.factory_org_id, prod), false) and coalesce(new.has_epd, false);
  end if;
  new.confirmed_gap := coalesce(app.confirmed_gap(new.factory_org_id, w1, w2), false);
  return new;
end $$;

-- Matchningen per fabrik: inkorgen och rätten att svara
create or replace function app.can_answer(l uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from public.request_lines rl
    join public.requests r on r.id = rl.request_id
    join public.organizations f on f.id = app.my_org()
    where rl.id = l and not rl.removed and rl.chosen_org_id is null and r.deleted_at is null
      and r.review in ('ok','godkand')
      and f.role in ('fabrik','bada') and f.status <> 'avstangd'
      and app.org_has_product(f.id, rl.product) and r.buyer_org_id <> f.id
      and app.org_active(r.buyer_org_id)
      and (app.org_in_range(f.id, rl.product, r.lat, r.lng, rl.radius_km, rl.include_pl)
           or (r.urgent and app.confirmed_gap(f.id, r.first_week, r.last_week)
               and app.org_in_range(f.id, rl.product, r.lat, r.lng, 500, false))
           or exists(select 1 from public.answers a where a.line_id = rl.id and a.factory_org_id = f.id)))
$$;

drop function if exists public.factory_inbox();
create function public.factory_inbox()
 returns table(line_id uuid, request_id uuid, product text, spec text, unit public.qty_unit, qty numeric, height_mm integer, elements integer, concrete_mm integer, t1 integer, t2 integer, t3 integer, arm numeric, line_edited_at timestamp with time zone, city text, first_week integer, last_week integer, all_from_one boolean, drawings text, request_created_at timestamp with time zone, request_edited_at timestamp with time zone, chosen_me boolean, chosen_other boolean, outcome public.deal_outcome, buyer_name text, buyer_contact text, buyer_phone text, buyer_email text, addr text, min_climate_level smallint, epd_required boolean, kind text, lat double precision, lng double precision, answer_by timestamp with time zone, urgent boolean, gap_match boolean)
 language sql stable security definer set search_path to ''
as $$
  select rl.id, r.id, rl.product, rl.spec, rl.unit, rl.qty, rl.height_mm, rl.elements, rl.concrete_mm,
         rl.t1, rl.t2, rl.t3, rl.arm, rl.edited_at, r.city, r.first_week, r.last_week, r.all_from_one,
         r.drawings, r.created_at, r.edited_at,
         rl.chosen_org_id = f.id, rl.chosen_org_id is not null and rl.chosen_org_id <> f.id,
         case when rl.chosen_org_id = f.id then rl.outcome end,
         case when rl.chosen_org_id = f.id then b.name end,
         case when rl.chosen_org_id = f.id then b.contact_name end,
         case when rl.chosen_org_id = f.id then b.phone end,
         case when rl.chosen_org_id = f.id then b.email end,
         case when rl.chosen_org_id = f.id then r.addr end,
         r.min_climate_level, r.epd_required, r.kind,
         round(r.lat::numeric, 2)::double precision, round(r.lng::numeric, 2)::double precision,
         coalesce(r.reviewed_at, r.created_at) + interval '7 days',
         r.urgent, app.confirmed_gap(f.id, r.first_week, r.last_week)
  from public.organizations f
  join public.request_lines rl on app.org_has_product(f.id, rl.product) and not rl.removed
  join public.requests r on r.id = rl.request_id and r.deleted_at is null and r.buyer_org_id <> f.id
  join public.organizations b on b.id = r.buyer_org_id and b.status <> 'avstangd'
  where f.id = app.my_org() and f.role in ('fabrik','bada') and f.status <> 'avstangd'
    and (rl.chosen_org_id is null or rl.chosen_org_id = f.id
         or exists(select 1 from public.answers a where a.line_id = rl.id and a.factory_org_id = f.id))
    and (rl.chosen_org_id = f.id
         or exists(select 1 from public.answers a where a.line_id = rl.id and a.factory_org_id = f.id)
         or app.org_in_range(f.id, rl.product, r.lat, r.lng, rl.radius_km, rl.include_pl)
         or (r.urgent and app.confirmed_gap(f.id, r.first_week, r.last_week)
             and app.org_in_range(f.id, rl.product, r.lat, r.lng, 500, false)))
    and r.review in ('ok','godkand')
  order by r.created_at desc
$$;
grant execute on function public.factory_inbox() to authenticated;
