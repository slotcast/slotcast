-- Kontroll mot företagsregistren och fler användare per bolag (att göra 2026-11-26, Filip 2026-12-03).
-- Filen kan köras flera gånger.

-- ================= Kontroll mot företagsregistren =================
-- Funktionen "foretag" slår upp organisationsnumret: Bolagsverket (Sverige), CVR (Danmark) och
-- Wykaz podatników VAT (Polen). Hittas bolaget och är det verksamt verifieras ett nytt konto direkt.
-- Hittas det inte, är det inte verksamt eller svarar inte registret går kontot till Filip för granskning.
alter table public.organizations add column if not exists registry_status text check (registry_status in ('ok','inaktiv','ej_hittad','ej_svar'));
alter table public.organizations add column if not exists registry_name text;
alter table public.organizations add column if not exists registry_address text;
alter table public.organizations add column if not exists registry_form text;
alter table public.organizations add column if not exists registry_source text;
alter table public.organizations add column if not exists registry_checked_at timestamptz;

-- Registeruppgifterna sätts bara av funktionen och admin. Nytt nummer ger ny kontroll.
create or replace function public.guard_registry()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_admin() and coalesce(auth.role(), '') <> 'service_role'
     and (new.registry_status, new.registry_name, new.registry_address, new.registry_form, new.registry_source, new.registry_checked_at)
         is distinct from (old.registry_status, old.registry_name, old.registry_address, old.registry_form, old.registry_source, old.registry_checked_at)
  then raise exception 'Registeruppgifterna kan inte ändras'; end if;
  if (new.org_nr, new.country) is distinct from (old.org_nr, old.country) then
    new.registry_status := null; new.registry_name := null; new.registry_address := null;
    new.registry_form := null; new.registry_source := null; new.registry_checked_at := null;
  end if;
  return new;
end $$;
drop trigger if exists guard_registry on public.organizations;
create trigger guard_registry before update on public.organizations for each row execute function public.guard_registry();

-- Bolag att kontrollera: aldrig kontrollerade, eller där registret inte svarade (nytt försök efter 12 timmar)
create or replace function public.registry_due()
returns table(id uuid, country text, org_nr text, status text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.country, o.org_nr, o.status::text from public.organizations o
  where o.org_nr is not null
    and (o.registry_checked_at is null or (o.registry_status = 'ej_svar' and o.registry_checked_at < now() - interval '12 hours'))
  order by o.registry_checked_at nulls first, o.created_at
  limit 25
$$;
revoke all on function public.registry_due() from public, anon, authenticated;
grant execute on function public.registry_due() to service_role;

do $$ begin
  if not exists (select 1 from vault.secrets where name = 'foretag_cron') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'foretag_cron', 'Kontroll mot företagsregistren');
  end if;
end $$;
create or replace function public.foretag_cron_ok(s text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from vault.decrypted_secrets where name = 'foretag_cron' and decrypted_secret = s)
$$;
revoke all on function public.foretag_cron_ok(text) from public, anon, authenticated;
grant execute on function public.foretag_cron_ok(text) to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('registerkontroll') where exists (select 1 from cron.job where jobname = 'registerkontroll');
select cron.schedule('registerkontroll', '*/10 * * * *', $c$
  select net.http_post(
    url := 'https://rottbopdolyiparxkadd.supabase.co/functions/v1/foretag',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'foretag_cron')),
    body := '{"action":"check"}'::jsonb)
$c$);

-- ================= Fler användare per bolag =================
-- En användare i bolaget bjuder in en kollega med e-post. Kollegan registrerar sig via länken och hamnar i samma bolag,
-- utan eget organisationsnummer. Alla användare i bolaget har samma rättigheter. Inbjudan gäller i 14 dagar.
create table if not exists public.org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  token uuid not null default gen_random_uuid() unique,
  invited_by uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz
);
create unique index if not exists org_invites_open on public.org_invites(org_id, lower(email)) where accepted_at is null;
alter table public.org_invites enable row level security;
drop policy if exists org_invites_select on public.org_invites;
drop policy if exists org_invites_insert on public.org_invites;
drop policy if exists org_invites_delete on public.org_invites;
create policy org_invites_select on public.org_invites for select to authenticated using (org_id = app.my_org() or app.is_admin());
create policy org_invites_insert on public.org_invites for insert to authenticated with check (org_id = app.my_org() or app.is_admin());
create policy org_invites_delete on public.org_invites for delete to authenticated using ((org_id = app.my_org() or app.is_admin()) and accepted_at is null);
grant select, insert, delete on public.org_invites to authenticated;

create or replace function public.guard_invite()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.email := lower(trim(new.email));
  if new.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Skriv en giltig e-postadress'; end if;
  if not app.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    new.invited_by := auth.uid(); new.created_at := now(); new.expires_at := now() + interval '14 days'; new.accepted_at := null;
    new.token := gen_random_uuid();
  end if;
  if exists(select 1 from public.profiles p where lower(p.email) = new.email and p.org_id = new.org_id) then
    raise exception 'Personen finns redan i bolaget';
  end if;
  return new;
end $$;
drop trigger if exists guard_invite on public.org_invites;
create trigger guard_invite before insert on public.org_invites for each row execute function public.guard_invite();

-- Användarna i det egna bolaget
create or replace function public.org_members()
returns table(id uuid, full_name text, email text, created_at timestamptz, me boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.email, p.created_at, p.id = auth.uid()
  from public.profiles p where p.org_id = app.my_org() and app.my_org() is not null order by p.created_at
$$;
revoke all on function public.org_members() from public, anon;
grant execute on function public.org_members() to authenticated;

-- Ta bort en kollega ur bolaget (inte sig själv). Kontot finns kvar men är inte längre kopplat till bolaget.
create or replace function public.remove_member(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare o uuid := app.my_org();
begin
  if uid = auth.uid() then raise exception 'Du kan inte ta bort dig själv'; end if;
  if not app.is_admin() and (o is null or not exists(select 1 from public.profiles where id = uid and org_id = o)) then
    raise exception 'Användaren finns inte i bolaget';
  end if;
  update public.profiles set org_id = null where id = uid;
end $$;
revoke all on function public.remove_member(uuid) from public, anon;
grant execute on function public.remove_member(uuid) to authenticated;

-- Inbjudningssidan (utan inloggning): bolagets namn och e-postadressen, bara för en giltig inbjudan
create or replace function public.invite_info(t uuid)
returns table(company text, email text)
language sql stable security definer set search_path = '' as $$
  select o.name, i.email from public.org_invites i join public.organizations o on o.id = i.org_id
  where i.token = t and i.accepted_at is null and i.expires_at > now() and o.status <> 'avstangd'
$$;
grant execute on function public.invite_info(uuid) to anon, authenticated;

-- Registreringen: med en giltig inbjudan kopplas kontot till bolaget; annars krävs organisationsnummer
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); r public.org_role; o uuid; admins text; inv record;
  c text := upper(nullif(trim(m->>'country'), '')); nr text := app.orgnr_clean(upper(nullif(trim(m->>'country'), '')), m->>'org_nr');
begin
  select value into admins from public.app_settings where key = 'admin_emails';
  if nullif(m->>'invite', '') is not null then
    select i.* into inv from public.org_invites i join public.organizations g on g.id = i.org_id
      where i.token::text = m->>'invite' and i.accepted_at is null and i.expires_at > now() and g.status <> 'avstangd';
    if inv.id is null then raise exception 'Inbjudan gäller inte längre'; end if;
    if lower(new.email) <> inv.email then raise exception 'Inbjudan gäller en annan e-postadress'; end if;
    update public.org_invites set accepted_at = now() where id = inv.id;
    insert into public.profiles(id, org_id, full_name, email, is_admin)
    values (new.id, inv.org_id, nullif(trim(m->>'contact'), ''), new.email,
            coalesce(lower(new.email) = any(string_to_array(lower(replace(coalesce(admins, ''), ' ', '')), ',')), false));
    return new;
  end if;
  if c is null or c not in ('SE','DK','PL') or not app.orgnr_valid(c, nr) then
    raise exception 'Organisationsnumret är inte giltigt';
  end if;
  if exists(select 1 from public.organizations where country = c and org_nr = nr) then
    raise exception 'Organisationsnumret är redan registrerat';
  end if;
  r := case m->>'role' when 'fabrik' then 'fabrik'::public.org_role when 'bada' then 'bada'::public.org_role else 'kopare'::public.org_role end;
  insert into public.organizations(name, role, city, products, contact_name, phone, email, country, org_nr)
  values (coalesce(nullif(trim(m->>'company'), ''), split_part(new.email, '@', 2)), r, nullif(trim(m->>'city'), ''),
          coalesce(array(select jsonb_array_elements_text(case when jsonb_typeof(m->'products') = 'array' then m->'products' else '[]'::jsonb end)), '{}'),
          nullif(trim(m->>'contact'), ''), nullif(trim(m->>'phone'), ''), new.email, c, nr)
  returning id into o;
  insert into public.profiles(id, org_id, full_name, email, is_admin)
  values (new.id, o, nullif(trim(m->>'contact'), ''), new.email,
          coalesce(lower(new.email) = any(string_to_array(lower(replace(coalesce(admins, ''), ' ', '')), ',')), false));
  return new;
end $$;

-- Profilvakten: org_id får ändras av admin, av Slotcasts funktioner och när en kollega tas bort via remove_member
create or replace function public.guard_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if new.is_admin is distinct from old.is_admin or new.id is distinct from old.id
       or (new.org_id is distinct from old.org_id
           and not (new.org_id is null and coalesce(current_setting('slotcast.remove_member', true), '') = old.id::text))
    then raise exception 'Fältet kan inte ändras'; end if;
  end if;
  return new;
end $$;

create or replace function public.remove_member(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare o uuid := app.my_org();
begin
  if uid = auth.uid() then raise exception 'Du kan inte ta bort dig själv'; end if;
  if not app.is_admin() and (o is null or not exists(select 1 from public.profiles where id = uid and org_id = o)) then
    raise exception 'Användaren finns inte i bolaget';
  end if;
  perform set_config('slotcast.remove_member', uid::text, true);
  update public.profiles set org_id = null where id = uid;
  perform set_config('slotcast.remove_member', '', true);
end $$;
revoke all on function public.remove_member(uuid) from public, anon;
grant execute on function public.remove_member(uuid) to authenticated;
