-- Mejl för luckor, månadsfrågan och fabriker som inte blev valda (beslut 10; att göra 2026-11-26 och 2026-12-03).
-- Funktionen "luckor" skickar mejlen (dagligen från pg_cron) och tar emot svaren på månadsfrågan från mejlets länkar.
-- Utan RESEND_API_KEY skickas inget och inget markeras som skickat. Filen kan köras flera gånger.

-- ---------- Månadsfrågan per mejl ----------
alter table public.organizations add column if not exists air_token uuid not null default gen_random_uuid();
alter table public.organizations add column if not exists air_asked_at timestamptz;
create unique index if not exists organizations_air_token on public.organizations(air_token);

-- Ingen användare kan ändra token eller när frågan skickades (bara Slotcasts funktion och admin)
create or replace function public.guard_air()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_admin() and coalesce(auth.role(), '') <> 'service_role'
     and (new.air_token, new.air_asked_at) is distinct from (old.air_token, old.air_asked_at)
  then raise exception 'Fältet kan inte ändras'; end if;
  return new;
end $$;
drop trigger if exists guard_air on public.organizations;
create trigger guard_air before update on public.organizations for each row execute function public.guard_air();

-- ---------- Bevakning av luckor per region (köpare) ----------
create table if not exists public.gap_watch (
  org_id uuid not null references public.organizations(id) on delete cascade,
  region text not null,
  created_at timestamptz not null default now(),
  primary key (org_id, region)
);
alter table public.gap_watch enable row level security;
drop policy if exists gap_watch_own on public.gap_watch;
create policy gap_watch_own on public.gap_watch for all to authenticated
  using (org_id = app.my_org() or app.is_admin()) with check (org_id = app.my_org() or app.is_admin());
grant select, insert, delete on public.gap_watch to authenticated;

alter table public.gaps add column if not exists notified_at timestamptz;
-- Luckor som fanns innan mejlen byggdes ska inte mejlas
update public.gaps set notified_at = now() where notified_at is null and created_at < timestamptz '2026-12-03 18:00+00';

-- Nya luckor att mejla om, med de köpare som bevakar regionen (inte fabriken själv)
create or replace function public.gap_watch_due()
returns table(gap_id uuid, region text, m2 integer, week_from integer, week_to integer, has_price boolean, watcher uuid)
language sql stable security definer set search_path = '' as $$
  select g.id, app.region_of(o.city), g.m2, g.week_from, g.week_to,
         nullif(trim(coalesce(g.price_note, '')), '') is not null, w.org_id
  from public.gaps g
  join public.organizations o on o.id = g.org_id and o.status <> 'avstangd'
  left join public.gap_watch w on w.region = app.region_of(o.city) and w.org_id <> g.org_id
    and exists(select 1 from public.organizations b where b.id = w.org_id and b.status <> 'avstangd')
  where g.notified_at is null and not g.removed and g.expires_at > now()
$$;
revoke all on function public.gap_watch_due() from public, anon, authenticated;
grant execute on function public.gap_watch_due() to service_role;

-- ---------- Fabriker som inte blev valda ----------
alter table public.answers add column if not exists lost_notified_at timestamptz;
-- Svar på rader där köparen redan valt innan mejlen byggdes ska inte mejlas
update public.answers a set lost_notified_at = now()
  from public.request_lines rl where rl.id = a.line_id and rl.chosen_org_id is not null and rl.chosen_at < timestamptz '2026-12-03 18:00+00'
    and a.lost_notified_at is null;

create or replace function public.lost_due()
returns table(answer_id uuid, factory uuid, product text, spec text, qty numeric, unit text, city text)
language sql stable security definer set search_path = '' as $$
  select a.id, a.factory_org_id, rl.product, rl.spec, rl.qty, rl.unit::text, r.city
  from public.answers a
  join public.request_lines rl on rl.id = a.line_id and not rl.removed
  join public.requests r on r.id = rl.request_id and r.deleted_at is null
  where rl.chosen_org_id is not null and rl.chosen_org_id <> a.factory_org_id
    and a.status in ('helt','delvis') and a.lost_notified_at is null
$$;
revoke all on function public.lost_due() from public, anon, authenticated;
grant execute on function public.lost_due() to service_role;

-- ---------- Hemlighet och dagligt anrop ----------
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'luckor_cron') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'luckor_cron', 'Dagliga mejl om luckor');
  end if;
end $$;
create or replace function public.luckor_cron_ok(s text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from vault.decrypted_secrets where name = 'luckor_cron' and decrypted_secret = s)
$$;
revoke all on function public.luckor_cron_ok(text) from public, anon, authenticated;
grant execute on function public.luckor_cron_ok(text) to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('luckor-mejl') where exists (select 1 from cron.job where jobname = 'luckor-mejl');
select cron.schedule('luckor-mejl', '15 7 * * *', $c$
  select net.http_post(
    url := 'https://rottbopdolyiparxkadd.supabase.co/functions/v1/luckor',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'luckor_cron')),
    body := '{"action":"send"}'::jsonb)
$c$);
