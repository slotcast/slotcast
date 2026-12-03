-- Luckor, Brådskande, Kontrollerad EPD och avgift per kvartal (beslut 10 i ny lydelse, 42, 43 och 44; 2026-12-03).
-- Kör hela filen i Supabase (SQL-editorn) innan koden publiceras. Filen kan köras flera gånger.

-- ---------- Region för en ort (samma indelning som orterna i appen) ----------
create or replace function app.region_of(city text)
returns text language sql immutable set search_path = '' as $$
  select case
    when city in ('Stockholm Innerstaden', 'Stockholm Norr', 'Stockholm Söder', 'Södertälje', 'Norrtälje', 'Nykvarn', 'Upplands-Bro', 'Märsta', 'Vallentuna', 'Värmdö', 'Nynäshamn') then 'Stockholm'
    when city in ('Uppsala', 'Enköping', 'Västerås', 'Eskilstuna', 'Strängnäs', 'Köping', 'Sala', 'Fagersta', 'Nyköping', 'Katrineholm', 'Örebro', 'Karlskoga', 'Kumla') then 'Uppsala och Mälardalen'
    when city in ('Linköping', 'Norrköping', 'Motala', 'Mjölby', 'Finspång', 'Vadstena') then 'Östergötland'
    when city in ('Göteborg', 'Kungälv', 'Borås', 'Alingsås', 'Trollhättan', 'Uddevalla', 'Skövde', 'Lidköping', 'Varberg', 'Kungsbacka', 'Halmstad') then 'Västsverige'
    when city in ('Jönköping', 'Värnamo', 'Växjö', 'Kalmar', 'Västervik', 'Vetlanda', 'Nässjö', 'Nybro', 'Vinninga', 'Visby') then 'Småland och öarna'
    when city in ('Malmö', 'Lund', 'Helsingborg', 'Landskrona', 'Trelleborg', 'Ystad', 'Kristianstad', 'Hässleholm', 'Höör', 'Karlskrona', 'Karlshamn') then 'Skåne och Blekinge'
    when city in ('Karlstad', 'Arvika', 'Kristinehamn', 'Falun', 'Borlänge', 'Ludvika', 'Mora', 'Avesta') then 'Värmland och Dalarna'
    when city in ('Gävle', 'Sandviken', 'Hudiksvall', 'Söderhamn', 'Sundsvall', 'Härnösand', 'Örnsköldsvik', 'Östersund', 'Umeå', 'Skellefteå', 'Luleå', 'Piteå', 'Kiruna') then 'Norrland'
    when city like '%(DK)' then 'Danmark'
    when city like '%(PL)' then 'Polen'
    when city like '%(%)' then 'Utlandet'
    when city is null then null
    else 'Sverige'
  end
$$;

-- Veckor lagras som år*100 + vecka (ISO), som i appen
create or replace function app.iso_week(t timestamptz)
returns integer language sql stable set search_path = '' as $$
  select to_char(t, 'IYYYIW')::integer
$$;

-- ---------- Luckor (beslut 10) ----------
-- Fabriken anmäler en lucka: veckor, ungefärlig mängd i m² och gärna ett luckpris. Ingen produkt.
-- Luckan gäller i fyra veckor och försvinner sedan av sig själv.
create table if not exists public.gaps (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  week_from integer not null,
  week_to integer not null,
  m2 integer check (m2 is null or m2 > 0),
  price_note text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '28 days',
  removed boolean not null default false,
  check (week_to >= week_from)
);
create index if not exists gaps_org on public.gaps(org_id) where not removed;
alter table public.gaps enable row level security;
drop policy if exists gaps_select on public.gaps;
drop policy if exists gaps_insert on public.gaps;
drop policy if exists gaps_update on public.gaps;
create policy gaps_select on public.gaps for select to authenticated using (org_id = app.my_org() or app.is_admin());
create policy gaps_insert on public.gaps for insert to authenticated with check (org_id = app.my_org() or app.is_admin());
create policy gaps_update on public.gaps for update to authenticated using (org_id = app.my_org() or app.is_admin()) with check (org_id = app.my_org() or app.is_admin());
grant select, insert, update on public.gaps to authenticated;

-- Fabriken kan inte förlänga en lucka genom att ändra datumen
create or replace function public.guard_gap()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if app.is_admin() then return new; end if;
  if tg_op = 'INSERT' then new.created_at := now(); new.expires_at := now() + interval '28 days'; new.removed := false;
  else new.created_at := old.created_at; new.expires_at := old.expires_at; new.org_id := old.org_id; end if;
  return new;
end $$;
drop trigger if exists guard_gap on public.gaps;
create trigger guard_gap before insert or update on public.gaps for each row execute function public.guard_gap();

-- Månadsfrågan: "Har ni luft de närmaste 4–12 veckorna?" Ja, Lite eller Nej. Svaret gäller i en månad.
alter table public.organizations add column if not exists air text check (air in ('ja','lite','nej'));
alter table public.organizations add column if not exists air_at timestamptz;

-- Bekräftad lucka: en lucka som överlappar köparens veckor, eller Ja på månadsfrågan senaste 30 dagarna
-- när köparens första leveransvecka ligger inom de närmaste 12 veckorna.
create or replace function app.confirmed_gap(org uuid, w1 integer, w2 integer)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.gaps g where g.org_id = org and not g.removed and g.expires_at > now()
                  and g.week_from <= w2 and g.week_to >= w1)
      or exists(select 1 from public.organizations o where o.id = org and o.air = 'ja' and o.air_at > now() - interval '30 days'
                  and w1 <= app.iso_week(now() + interval '12 weeks'))
$$;

-- Lediga luckor för köpare: anonymt, med region i stället för ort och utan pris
create or replace function public.open_gaps()
returns table(id uuid, region text, m2 integer, week_from integer, week_to integer, has_price boolean, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.id, app.region_of(o.city), g.m2, g.week_from, g.week_to, nullif(trim(coalesce(g.price_note, '')), '') is not null, g.expires_at
  from public.gaps g join public.organizations o on o.id = g.org_id
  where not g.removed and g.expires_at > now() and g.week_to >= app.iso_week(now())
    and o.status <> 'avstangd' and o.role in ('fabrik','bada')
    and exists(select 1 from public.organizations me where me.id = app.my_org() and me.status <> 'avstangd')
  order by g.week_from, g.created_at
$$;
revoke all on function public.open_gaps() from public, anon;
grant execute on function public.open_gaps() to authenticated;

-- ---------- Brådskande (beslut 44) ----------
alter table public.requests add column if not exists urgent boolean not null default false;

-- Fabriken får svara: som tidigare, eller om förfrågan är brådskande och fabriken har en bekräftad lucka inom 500 km
create or replace function app.can_answer(l uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from public.request_lines rl
    join public.requests r on r.id = rl.request_id
    join public.organizations f on f.id = app.my_org()
    where rl.id = l and not rl.removed and rl.chosen_org_id is null and r.deleted_at is null
      and r.review in ('ok','godkand')
      and f.role in ('fabrik','bada') and f.status <> 'avstangd'
      and rl.product = any(f.products) and r.buyer_org_id <> f.id
      and app.org_active(r.buyer_org_id)
      and (app.in_range(f.lat, f.lng, r.lat, r.lng, rl.radius_km, rl.include_pl)
           or (r.urgent and app.confirmed_gap(f.id, r.first_week, r.last_week)
               and app.in_range(f.lat, f.lng, r.lat, r.lng, 500, false))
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
  join public.request_lines rl on rl.product = any(f.products) and not rl.removed
  join public.requests r on r.id = rl.request_id and r.deleted_at is null and r.buyer_org_id <> f.id
  join public.organizations b on b.id = r.buyer_org_id and b.status <> 'avstangd'
  where f.id = app.my_org() and f.role in ('fabrik','bada') and f.status <> 'avstangd'
    and (rl.chosen_org_id is null or rl.chosen_org_id = f.id
         or exists(select 1 from public.answers a where a.line_id = rl.id and a.factory_org_id = f.id))
    and (rl.chosen_org_id = f.id
         or exists(select 1 from public.answers a where a.line_id = rl.id and a.factory_org_id = f.id)
         or app.in_range(f.lat, f.lng, r.lat, r.lng, rl.radius_km, rl.include_pl)
         or (r.urgent and app.confirmed_gap(f.id, r.first_week, r.last_week)
             and app.in_range(f.lat, f.lng, r.lat, r.lng, 500, false)))
    and r.review in ('ok','godkand')
  order by r.created_at desc
$$;
grant execute on function public.factory_inbox() to authenticated;

-- ---------- Kontrollerad EPD (beslut 43) ----------
-- Admin har stämt av EPD:n mot registret (finns, gäller produkten, inte utgången, värdet stämmer).
-- Kontrollen gäller bara så länge registreringsnummer, värde och enhet i profilen är desamma.
create table if not exists public.epd_checks (
  org_id uuid not null references public.organizations(id) on delete cascade,
  product text not null,
  reg text,
  value numeric,
  unit text,
  valid_until date,
  checked_at timestamptz not null default now(),
  checked_by uuid,
  primary key (org_id, product)
);
alter table public.epd_checks enable row level security;
drop policy if exists epd_checks_select on public.epd_checks;
drop policy if exists epd_checks_admin on public.epd_checks;
create policy epd_checks_select on public.epd_checks for select to authenticated using (org_id = app.my_org() or app.is_admin());
create policy epd_checks_admin on public.epd_checks for all to authenticated using (app.is_admin()) with check (app.is_admin());
grant select, insert, update, delete on public.epd_checks to authenticated;

create or replace function app.epd_verified(org uuid, prod text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from public.epd_checks c join public.organizations o on o.id = c.org_id
    where c.org_id = org and c.product = prod
      and (c.valid_until is null or c.valid_until >= current_date)
      and coalesce(c.reg, '') = coalesce(o.climate -> prod ->> 'reg', '')
      and c.value is not distinct from nullif(o.climate -> prod ->> 'v', '')::numeric
      and coalesce(c.unit, 'ton') = coalesce(o.climate -> prod ->> 'u', 'ton'))
$$;

-- ---------- Märkningar i svaret ----------
alter table public.answers add column if not exists confirmed_gap boolean not null default false;
alter table public.answers add column if not exists epd_verified boolean not null default false;

create or replace function public.mark_answer()
returns trigger language plpgsql security definer set search_path = '' as $$
declare w1 integer; w2 integer; prod text;
begin
  select r.first_week, r.last_week, rl.product into w1, w2, prod
  from public.request_lines rl join public.requests r on r.id = rl.request_id where rl.id = new.line_id;
  new.confirmed_gap := coalesce(app.confirmed_gap(new.factory_org_id, w1, w2), false);
  new.epd_verified := coalesce(app.epd_verified(new.factory_org_id, prod), false) and coalesce(new.has_epd, false);
  return new;
end $$;
drop trigger if exists mark_answer on public.answers;
create trigger mark_answer before insert or update on public.answers for each row execute function public.mark_answer();

-- ---------- Avgift per kvartal (beslut 42) ----------
-- Vunnet värde = volym × riktpris på rader där köparen valt fabriken och svarat Ja (Blev det affär?).
-- Affären räknas till kvartalet då köparen valde fabriken. Bekräftas den först efter kvartalsskiftet
-- räknas den vid nästa omräkning. Nivån räknas om den 1 januari, april, juli och oktober och gäller hela kvartalet.
alter table public.request_lines add column if not exists fee_quarter date;

create table if not exists public.fee_levels (
  org_id uuid not null references public.organizations(id) on delete cascade,
  quarter date not null,
  won_value numeric not null default 0,
  deals integer not null default 0,
  level text not null check (level in ('start','aktiv','etablerad','partner')),
  monthly_fee integer not null,
  computed_at timestamptz not null default now(),
  primary key (org_id, quarter)
);
alter table public.fee_levels enable row level security;
drop policy if exists fee_levels_select on public.fee_levels;
create policy fee_levels_select on public.fee_levels for select to authenticated using (org_id = app.my_org() or app.is_admin());
grant select on public.fee_levels to authenticated;

-- Fabriken och köparen kan inte sätta fee_quarter själva
create or replace function public.guard_fee_quarter()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if session_user not in ('postgres', 'supabase_admin') and coalesce(auth.role(), '') <> 'service_role' and not app.is_admin() then
    new.fee_quarter := case when tg_op = 'UPDATE' then old.fee_quarter else null end;
  end if;
  return new;
end $$;
drop trigger if exists guard_fee_quarter on public.request_lines;
create trigger guard_fee_quarter before insert or update on public.request_lines for each row execute function public.guard_fee_quarter();

-- Steg: Start under 375 000 kr (995 kr/mån), Aktiv 375 000–750 000 (2 495), Etablerad 750 000–1 500 000 (4 995), Partner över (9 995)
create or replace function app.fee_level(won numeric)
returns table(level text, monthly_fee integer) language sql immutable set search_path = '' as $$
  select case when won >= 1500000 then 'partner' when won >= 750000 then 'etablerad' when won >= 375000 then 'aktiv' else 'start' end,
         case when won >= 1500000 then 9995 when won >= 750000 then 4995 when won >= 375000 then 2495 else 995 end
$$;

-- En rads vunna värde: hela mängden eller den delvisa mängden gånger svarets riktpris
create or replace function app.line_value(l uuid)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(case when a.status = 'delvis' then a.qty else rl.qty end * a.price, 0)
  from public.request_lines rl join public.answers a on a.line_id = rl.id and a.factory_org_id = rl.chosen_org_id
  where rl.id = l
$$;

-- Räknar nivåerna för kvartalet som börjar q (första dagen i kvartalet). Kan köras om; samma affärer räknas inte två gånger.
create or replace function app.compute_fee_levels(q date default date_trunc('quarter', now())::date)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  q := date_trunc('quarter', q)::date;
  update public.request_lines rl set fee_quarter = q
  where rl.outcome = 'affar' and rl.chosen_org_id is not null and rl.chosen_at < q and not rl.removed
    and (rl.fee_quarter is null or rl.fee_quarter = q);
  insert into public.fee_levels(org_id, quarter, won_value, deals, level, monthly_fee, computed_at)
  select o.id, q, coalesce(w.won, 0), coalesce(w.n, 0), (app.fee_level(coalesce(w.won, 0))).level, (app.fee_level(coalesce(w.won, 0))).monthly_fee, now()
  from public.organizations o
  left join (select rl.chosen_org_id org_id, sum(app.line_value(rl.id)) won, count(*)::int n
             from public.request_lines rl where rl.fee_quarter = q group by rl.chosen_org_id) w on w.org_id = o.id
  where o.role in ('fabrik','bada') and o.status <> 'avstangd'
  on conflict (org_id, quarter) do update set won_value = excluded.won_value, deals = excluded.deals,
    level = excluded.level, monthly_fee = excluded.monthly_fee, computed_at = excluded.computed_at;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function app.compute_fee_levels(date) from public, anon, authenticated;

-- Fabrikens egen status: nivå och avgift i kvartalet, och vunnet hittills i kvartalet (grund för nästa kvartal)
create or replace function public.my_fee_status()
returns table(quarter date, level text, monthly_fee integer, won_prev numeric, won_now numeric, deals_now integer, next_level text, next_fee integer)
language sql stable security definer set search_path = '' as $$
  with q as (select date_trunc('quarter', now())::date q0),
  cur as (select fl.* from public.fee_levels fl, q where fl.org_id = app.my_org() and fl.quarter = q.q0),
  nowv as (select coalesce(sum(app.line_value(rl.id)), 0) won, count(*)::int n
           from public.request_lines rl, q
           where rl.chosen_org_id = app.my_org() and rl.outcome = 'affar' and not rl.removed
             and (rl.fee_quarter is null or rl.fee_quarter > q.q0))
  select q.q0, cur.level, cur.monthly_fee, cur.won_value, nowv.won, nowv.n,
         (app.fee_level(nowv.won)).level, (app.fee_level(nowv.won)).monthly_fee
  from q cross join nowv left join cur on true
$$;
revoke all on function public.my_fee_status() from public, anon;
grant execute on function public.my_fee_status() to authenticated;

-- Admin: alla fabriker med nivå i kvartalet och vunnet hittills
create or replace function public.fee_overview()
returns table(org_id uuid, name text, city text, level text, monthly_fee integer, won_prev numeric, won_now numeric, deals_now integer, next_level text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.name, o.city, fl.level, fl.monthly_fee, fl.won_value, coalesce(w.won, 0), coalesce(w.n, 0), (app.fee_level(coalesce(w.won, 0))).level
  from public.organizations o
  left join public.fee_levels fl on fl.org_id = o.id and fl.quarter = date_trunc('quarter', now())::date
  left join (select rl.chosen_org_id org_id, sum(app.line_value(rl.id)) won, count(*)::int n
             from public.request_lines rl
             where rl.outcome = 'affar' and not rl.removed and (rl.fee_quarter is null or rl.fee_quarter > date_trunc('quarter', now())::date)
             group by rl.chosen_org_id) w on w.org_id = o.id
  where app.is_admin() and o.role in ('fabrik','bada')
  order by coalesce(w.won, 0) desc, o.name
$$;
revoke all on function public.fee_overview() from public, anon;
grant execute on function public.fee_overview() to authenticated;

-- Omräkning 00.05 UTC den 1 januari, april, juli och oktober. Första gången 1 april 2027 (gratis till och med mars 2027).
create extension if not exists pg_cron;
select cron.unschedule('avgiftsniva') where exists (select 1 from cron.job where jobname = 'avgiftsniva');
select cron.schedule('avgiftsniva', '5 0 1 1,4,7,10 *', $c$select app.compute_fee_levels(date_trunc('quarter', now())::date)$c$);
