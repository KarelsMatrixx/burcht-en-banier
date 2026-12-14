-- Aldervale 0.223.0: vrienden, online-status en uitnodigen voor een duel.
-- Plakken in Supabase > project aldervale > SQL Editor > Run (na tools/tabel-spelerstand.sql).
--
-- Privacy:
-- - Je vindt iemand met zijn vriendcode (6 tekens) of op zijn profielnaam (Karel koos 14 dec ook zoeken op naam).
--   Wie "Let others find me by name" uitzet (vindbaar = false), is alleen nog met de code te vinden.
-- - Anderen zien alleen je zelfgekozen profielnaam en banier (uit je stand), nooit je Google-naam of e-mailadres.
-- - Online-status en "laatst gezien" zien alleen je vrienden, en niet als je "Show when I'm online" uitzet.
-- - De telefoon komt nooit bij de tabellen zelf: alles gaat via de functies hieronder (RLS aan, geen policies).
-- - Account wissen (wis_mijn_account) haalt via "on delete cascade" ook je vrienden en uitnodigingen weg.

create table public.vriendkaart (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  gezien timestamptz,
  bezig text not null default '' check (bezig in ('', 'spel', 'duel')),
  verberg boolean not null default false,
  vindbaar boolean not null default true
);
comment on table public.vriendkaart is 'Aldervale: vriendcode en online-status per speler. Alleen via de vriend_* functies.';

create table public.vriendschap (
  van uuid not null references auth.users(id) on delete cascade,     -- wie het verzoek stuurde
  naar uuid not null references auth.users(id) on delete cascade,
  geaccepteerd boolean not null default false,
  gemaakt timestamptz not null default now(),
  primary key (van, naar),
  constraint niet_jezelf check (van <> naar)
);
create index vriendschap_naar on public.vriendschap (naar);
comment on table public.vriendschap is 'Aldervale: vriendschappen en open verzoeken (een rij per paar). Alleen via de vriend_* functies.';

create table public.uitnodiging (
  id bigint generated always as identity primary key,
  van uuid not null references auth.users(id) on delete cascade,
  naar uuid not null references auth.users(id) on delete cascade,
  kamer text not null check (kamer ~ '^[A-Z0-9]{5}$'),
  duel boolean not null default true,
  gemaakt timestamptz not null default now()
);
create index uitnodiging_naar on public.uitnodiging (naar, gemaakt);
comment on table public.uitnodiging is 'Aldervale: uitnodiging voor een vriendschappelijk potje (kamercode). Geldig 10 minuten.';

alter table public.vriendkaart enable row level security;
alter table public.vriendschap enable row level security;
alter table public.uitnodiging enable row level security;
revoke all on public.vriendkaart, public.vriendschap, public.uitnodiging from anon, authenticated;

-- ---------- Hulpjes (niet aan te roepen door de telefoon) ----------

-- Naam en banier uit de stand. Een kapotte waarde mag de lijst niet breken.
create or replace function public.vriend_profiel(uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p jsonb;
begin
  select (s.stand ->> 'burcht-banier.profiel')::jsonb into p from public.spelerstand s where s.user_id = uid;
  return jsonb_build_object(
    'naam', coalesce(nullif(left(btrim(p ->> 'naam'), 18), ''), 'Nameless knight'),
    'banier', case when jsonb_typeof(p -> 'banier') = 'object' then p -> 'banier' else null end);
exception when others then
  return jsonb_build_object('naam', 'Nameless knight', 'banier', null);
end;
$$;

-- Eigen kaart, met een nieuwe unieke code als die er nog niet is.
create or replace function public.vriend_kaart_van(uid uuid)
returns public.vriendkaart
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.vriendkaart;
  tekens constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- geen 0/O en 1/I: makkelijk over te typen
  c text;
begin
  select * into k from public.vriendkaart where user_id = uid;
  if found then return k; end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(tekens, 1 + floor(random() * length(tekens))::int, 1);
    end loop;
    begin
      insert into public.vriendkaart (user_id, code) values (uid, c) returning * into k;
      return k;
    exception when unique_violation then
      select * into k from public.vriendkaart where user_id = uid;   -- tegelijk aangemaakt
      if found then return k; end if;                                -- anders: code bestond al, opnieuw
    end;
  end loop;
end;
$$;

create or replace function public.vriend_id_van(vcode text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select user_id from public.vriendkaart where code = upper(replace(btrim(coalesce(vcode, '')), '-', ''));
$$;

revoke all on function public.vriend_profiel(uuid), public.vriend_kaart_van(uuid), public.vriend_id_van(text) from public, anon, authenticated;

-- ---------- Voor de telefoon (alleen ingelogd) ----------

-- Mijn vriendcode en of ik mijn online-status verberg.
create or replace function public.vriend_mij()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.vriendkaart;
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  k := public.vriend_kaart_van(auth.uid());
  return jsonb_build_object('code', k.code, 'verberg', k.verberg, 'vindbaar', k.vindbaar);
end;
$$;

-- Seintje "ik ben er" (elke minuut zolang het spel open is). bezig: '' (menu), 'spel' of 'duel'.
create or replace function public.vriend_ben_er(wat text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  perform public.vriend_kaart_van(auth.uid());
  update public.vriendkaart
     set gezien = now(), bezig = case when wat in ('spel', 'duel') then wat else '' end
   where user_id = auth.uid();
end;
$$;

create or replace function public.vriend_verberg(aan boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  perform public.vriend_kaart_van(auth.uid());
  update public.vriendkaart set verberg = coalesce(aan, false) where user_id = auth.uid();
end;
$$;

create or replace function public.vriend_vindbaar(aan boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  perform public.vriend_kaart_van(auth.uid());
  update public.vriendkaart set vindbaar = coalesce(aan, true) where user_id = auth.uid();
end;
$$;

-- Zoeken op profielnaam (minstens 2 tekens, hoogstens 10 treffers) of op een precieze vriendcode.
-- relatie: '' | vriend | uitgaand | inkomend. Spelers zonder eigen naam ("Nameless knight") zijn niet op naam te vinden.
create or replace function public.vriend_zoek(zoek text)
returns table (code text, naam text, banier jsonb, relatie text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  ik uuid := auth.uid();
  q text := left(btrim(coalesce(zoek, '')), 18);
  patroon text;
  r record;
  k public.vriendkaart;
  v public.vriendschap;
begin
  if ik is null then raise exception 'niet ingelogd'; end if;
  if length(q) < 2 then return; end if;
  patroon := '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  for r in
    select t.uid, t.p from (
      select s.user_id as uid, public.vriend_profiel(s.user_id) as p,
             (kk.code is not null and kk.code = upper(replace(q, '-', ''))) as opcode,
             coalesce(kk.vindbaar, true) as vindbaar
        from public.spelerstand s
        left join public.vriendkaart kk on kk.user_id = s.user_id
       where s.user_id <> ik
    ) t
    where t.opcode or (t.vindbaar and t.p ->> 'naam' <> 'Nameless knight' and t.p ->> 'naam' ilike patroon)
    order by t.opcode desc, lower(t.p ->> 'naam') = lower(q) desc, t.p ->> 'naam'
    limit 10
  loop
    k := public.vriend_kaart_van(r.uid);
    select * into v from public.vriendschap x where (x.van = ik and x.naar = r.uid) or (x.van = r.uid and x.naar = ik);
    code := k.code;
    naam := r.p ->> 'naam';
    banier := r.p -> 'banier';
    relatie := case when v.van is null then '' when v.geaccepteerd then 'vriend' when v.van = ik then 'uitgaand' else 'inkomend' end;
    return next;
  end loop;
end;
$$;

-- Vriend toevoegen met zijn code. Antwoord: onbekend | zelf | vol | al_verzocht | al_vrienden | verzocht | vrienden
create or replace function public.vriend_toevoegen(code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  ik uuid := auth.uid();
  hij uuid;
  r public.vriendschap;
begin
  if ik is null then raise exception 'niet ingelogd'; end if;
  perform public.vriend_kaart_van(ik);
  hij := public.vriend_id_van(code);
  if hij is null then return 'onbekend'; end if;
  if hij = ik then return 'zelf'; end if;
  select * into r from public.vriendschap where (van = ik and naar = hij) or (van = hij and naar = ik);
  if found then
    if r.geaccepteerd then return 'al_vrienden'; end if;
    if r.van = ik then return 'al_verzocht'; end if;
    update public.vriendschap set geaccepteerd = true where van = hij and naar = ik;   -- hij vroeg mij al: meteen vrienden
    return 'vrienden';
  end if;
  if (select count(*) from public.vriendschap where van = ik or naar = ik) >= 200
     or (select count(*) from public.vriendschap where van = ik and not geaccepteerd) >= 30 then
    return 'vol';
  end if;
  insert into public.vriendschap (van, naar) values (ik, hij);
  return 'verzocht';
end;
$$;

-- Verzoek van <code> aannemen (ja) of weigeren (nee).
create or replace function public.vriend_antwoord(code text, ja boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hij uuid := public.vriend_id_van(code);
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  if ja then
    update public.vriendschap set geaccepteerd = true where van = hij and naar = auth.uid();
  else
    delete from public.vriendschap where van = hij and naar = auth.uid() and not geaccepteerd;
  end if;
end;
$$;

-- Vriend verwijderen, of je eigen verzoek intrekken.
create or replace function public.vriend_verwijder(code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hij uuid := public.vriend_id_van(code);
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  delete from public.vriendschap where (van = auth.uid() and naar = hij) or (van = hij and naar = auth.uid());
  delete from public.uitnodiging where (van = auth.uid() and naar = hij) or (van = hij and naar = auth.uid());
end;
$$;

-- Mijn vrienden en verzoeken. soort: vriend | inkomend | uitgaand.
-- online en gezien alleen bij vrienden die hun status niet verbergen. Online = seintje in de laatste 150 s.
create or replace function public.vriend_lijst()
returns table (code text, naam text, banier jsonb, soort text, online boolean, bezig text, gezien timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  delete from public.uitnodiging where gemaakt < now() - interval '1 day';   -- opruimen
  return query
  select k.code,
         p ->> 'naam',
         p -> 'banier',
         case when v.geaccepteerd then 'vriend' when v.naar = auth.uid() then 'inkomend' else 'uitgaand' end,
         coalesce(v.geaccepteerd and not k.verberg and k.gezien > now() - interval '150 seconds', false),
         case when v.geaccepteerd and not k.verberg and k.gezien > now() - interval '150 seconds' then k.bezig else '' end,
         case when v.geaccepteerd and not k.verberg then k.gezien else null end
    from public.vriendschap v
    join public.vriendkaart k on k.user_id = case when v.van = auth.uid() then v.naar else v.van end
    cross join lateral public.vriend_profiel(k.user_id) p
   where v.van = auth.uid() or v.naar = auth.uid()
   order by case when v.geaccepteerd then 1 when v.naar = auth.uid() then 0 else 2 end, 5 desc, lower(p ->> 'naam');
end;
$$;

-- Een vriend uitnodigen in mijn kamer (de telefoon maakte de kamer al). Alleen bij echte vrienden.
create or replace function public.vriend_nodig_uit(code text, kamer text, duel boolean default true)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  hij uuid := public.vriend_id_van(code);
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  if hij is null or not exists (select 1 from public.vriendschap
      where geaccepteerd and ((van = auth.uid() and naar = hij) or (van = hij and naar = auth.uid()))) then
    return false;
  end if;
  delete from public.uitnodiging where van = auth.uid();   -- één open uitnodiging per speler
  insert into public.uitnodiging (van, naar, kamer, duel) values (auth.uid(), hij, upper(kamer), coalesce(duel, true));
  return true;
end;
$$;

-- Uitnodigingen voor mij van de laatste 10 minuten.
create or replace function public.vriend_uitnodigingen()
returns table (id bigint, code text, naam text, banier jsonb, kamer text, duel boolean, gemaakt timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  return query
  select u.id, k.code, p ->> 'naam', p -> 'banier', u.kamer, u.duel, u.gemaakt
    from public.uitnodiging u
    join public.vriendkaart k on k.user_id = u.van
    cross join lateral public.vriend_profiel(u.van) p
   where u.naar = auth.uid() and u.gemaakt > now() - interval '10 minutes'
   order by u.gemaakt desc;
end;
$$;

-- Uitnodiging weg (aangenomen, geweigerd of ingetrokken).
create or replace function public.vriend_uitnodiging_weg(id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  delete from public.uitnodiging u where u.id = vriend_uitnodiging_weg.id and (u.naar = auth.uid() or u.van = auth.uid());
end;
$$;

revoke all on function public.vriend_mij(), public.vriend_ben_er(text), public.vriend_verberg(boolean),
  public.vriend_vindbaar(boolean), public.vriend_zoek(text),
  public.vriend_toevoegen(text), public.vriend_antwoord(text, boolean), public.vriend_verwijder(text),
  public.vriend_lijst(), public.vriend_nodig_uit(text, text, boolean), public.vriend_uitnodigingen(),
  public.vriend_uitnodiging_weg(bigint) from public, anon;
grant execute on function public.vriend_mij(), public.vriend_ben_er(text), public.vriend_verberg(boolean),
  public.vriend_vindbaar(boolean), public.vriend_zoek(text),
  public.vriend_toevoegen(text), public.vriend_antwoord(text, boolean), public.vriend_verwijder(text),
  public.vriend_lijst(), public.vriend_nodig_uit(text, text, boolean), public.vriend_uitnodigingen(),
  public.vriend_uitnodiging_weg(bigint) to authenticated;
