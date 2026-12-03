-- Organisationsnummer tvingande vid registrering (att göra 2026-11-26). Sverige, Danmark och Polen.
-- Formatkontroll: Luhn för svenska nummer, kontrollsiffra för CVR (Danmark) och NIP (Polen).
-- Ett företagskonto per organisationsnummer. Befintliga konton behöver inte fylla i numret förrän Filip säger till.
-- Kontroll mot företagsregistren (Bolagsverket, CVR, KRS/REGON) är inte byggd; nya konton verifieras av admin som tidigare.
-- Filen kan köras flera gånger.

alter table public.organizations add column if not exists country text check (country in ('SE','DK','PL'));
alter table public.organizations add column if not exists org_nr text;

create or replace function app.orgnr_clean(c text, nr text)
returns text language sql immutable set search_path = '' as $$
  select case
    when c = 'SE' and length(regexp_replace(coalesce(nr, ''), '\D', '', 'g')) = 12
         and left(regexp_replace(nr, '\D', '', 'g'), 2) in ('16','19','20')
      then right(regexp_replace(nr, '\D', '', 'g'), 10)
    else nullif(regexp_replace(coalesce(nr, ''), '\D', '', 'g'), '') end
$$;

create or replace function app.orgnr_valid(c text, nr text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare d text := app.orgnr_clean(c, nr); s int := 0; x int; i int;
begin
  if d is null then return false; end if;
  if c = 'SE' then
    if length(d) <> 10 then return false; end if;
    for i in 1..10 loop
      x := substr(d, i, 1)::int * case when i % 2 = 1 then 2 else 1 end;
      s := s + case when x > 9 then x - 9 else x end;
    end loop;
    return s % 10 = 0;
  elsif c = 'DK' then
    if length(d) <> 8 then return false; end if;
    for i in 1..8 loop s := s + substr(d, i, 1)::int * (array[2,7,6,5,4,3,2,1])[i]; end loop;
    return s % 11 = 0;
  elsif c = 'PL' then
    if length(d) <> 10 then return false; end if;
    for i in 1..9 loop s := s + substr(d, i, 1)::int * (array[6,5,7,2,3,4,5,6,7])[i]; end loop;
    return s % 11 <> 10 and s % 11 = substr(d, 10, 1)::int;
  end if;
  return false;
end $$;

create unique index if not exists organizations_org_nr on public.organizations(country, org_nr) where org_nr is not null;

-- Numret sparas rensat och måste vara giltigt. När det är satt kan bara admin ändra det.
create or replace function public.guard_orgnr()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.org_nr is not null or new.country is not null then
    new.org_nr := app.orgnr_clean(new.country, new.org_nr);
    if new.country is null or not app.orgnr_valid(new.country, new.org_nr) then
      raise exception 'Organisationsnumret är inte giltigt';
    end if;
  end if;
  if tg_op = 'UPDATE' and old.org_nr is not null and not app.is_admin() and coalesce(auth.role(), '') <> 'service_role'
     and (new.org_nr, new.country) is distinct from (old.org_nr, old.country)
  then raise exception 'Organisationsnumret kan bara ändras av Slotcast'; end if;
  return new;
end $$;
drop trigger if exists guard_orgnr on public.organizations;
create trigger guard_orgnr before insert or update on public.organizations for each row execute function public.guard_orgnr();

-- Registreringen: organisationsnummer krävs för nya konton
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); r public.org_role; o uuid; admins text;
  c text := upper(nullif(trim(m->>'country'), '')); nr text := app.orgnr_clean(upper(nullif(trim(m->>'country'), '')), m->>'org_nr');
begin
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
  select value into admins from public.app_settings where key = 'admin_emails';
  insert into public.profiles(id, org_id, full_name, email, is_admin)
  values (new.id, o, nullif(trim(m->>'contact'), ''), new.email,
          coalesce(lower(new.email) = any(string_to_array(lower(replace(coalesce(admins, ''), ' ', '')), ',')), false));
  return new;
end $$;
