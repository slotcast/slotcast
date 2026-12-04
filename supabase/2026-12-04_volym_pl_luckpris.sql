-- 2026-12-04: tre ändringar i sajten (beslut 24, 29, 44 och en ny lydelse av luckor).
--  1. Volymkontroll: 4 000 m² och uppåt går till granskning (ej bara över 4 000 m²).
--  2. Brådskande når inte polska fabriker; matchning och inkorg uppdateras (can_answer, factory_inbox).
--  3. Lediga luckor visar luckpriset för köparen (open_gaps returnerar price_note i stället för has_price).
-- Körs i SQL-editorn i Supabase. Sedan publiceras sajten och granskning-funktionen deployas om.

-- Volymkontroll: 4 000 m² och uppåt (inte bara över) går till granskning (beslut 24 och 29, 2026-12-04).
create or replace function app.volume_outside(u public.qty_unit, q numeric, h integer)
returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(app.line_m2(u, q, h) < (select value::numeric from public.app_settings where key = 'review_min_m2')
               or app.line_m2(u, q, h) >= (select value::numeric from public.app_settings where key = 'review_max_m2'), false)
$$;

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
           or (r.urgent and f.country is distinct from 'PL' and app.confirmed_gap(f.id, r.first_week, r.last_week)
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
         or (r.urgent and f.country is distinct from 'PL' and app.confirmed_gap(f.id, r.first_week, r.last_week)
             and app.org_in_range(f.id, rl.product, r.lat, r.lng, 500, false)))
    and r.review in ('ok','godkand')
  order by r.created_at desc
$$;
grant execute on function public.factory_inbox() to authenticated;

-- Lediga luckor för köpare: anonymt, med region i stället för ort. Luckpriset visas nu för köparen (2026-12-04).
drop function if exists public.open_gaps();
create function public.open_gaps()
returns table(id uuid, region text, m2 integer, week_from integer, week_to integer, price_note text, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.id, app.region_of(o.city), g.m2, g.week_from, g.week_to, nullif(trim(coalesce(g.price_note, '')), ''), g.expires_at
  from public.gaps g join public.organizations o on o.id = g.org_id
  where not g.removed and g.expires_at > now() and g.week_to >= app.iso_week(now())
    and o.status <> 'avstangd' and o.role in ('fabrik','bada')
    and exists(select 1 from public.organizations me where me.id = app.my_org() and me.status <> 'avstangd')
  order by g.week_from, g.created_at
$$;
revoke all on function public.open_gaps() from public, anon;
grant execute on function public.open_gaps() to authenticated;
