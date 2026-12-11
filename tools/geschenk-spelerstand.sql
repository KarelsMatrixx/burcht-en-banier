-- Aldervale 0.206.0: geschenk van de game developer, door de SERVER bepaald en maar een keer per account.
-- Plakken in Supabase > project aldervale > SQL Editor > Run (na tabel-spelerstand.sql).
--
-- Het e-mailadres van de ontwikkelaar staat bewust NIET in dit bestand of in de repo. Dat voeg je los toe:
--   insert into public.ontwikkelaars (email, goud, diamanten) values ('jouw-adres@gmail.com', 100000, 100000);
-- (het adres met kleine letters; het moet het door Google bevestigde adres van het account zijn)

-- Wie een groot geschenk en alle levels krijgt. Niet leesbaar of schrijfbaar vanuit de app (RLS aan, geen regels).
create table public.ontwikkelaars (
  email text primary key check (email = lower(email)),
  goud integer not null check (goud >= 0),
  diamanten integer not null check (diamanten >= 0),
  alles_gehaald boolean not null default true
);
alter table public.ontwikkelaars enable row level security;
revoke all on public.ontwikkelaars from anon, authenticated;

-- Wat al gegeven is, per e-mailadres (als hash, niet leesbaar als adres). Bewust NIET gekoppeld aan het account:
-- wie zijn account wist en opnieuw aanmaakt met hetzelfde adres krijgt het geschenk niet nog eens.
-- Alleen de functie hieronder schrijft hierin.
create table public.geschenk_gekregen (
  adres_hash text primary key,
  soort text not null check (soort in ('welkom', 'ontwikkelaar')),
  goud integer not null,
  diamanten integer not null,
  alles_gehaald boolean not null default false,
  gegeven timestamptz not null default now()
);
alter table public.geschenk_gekregen enable row level security;
revoke all on public.geschenk_gekregen from anon, authenticated;

create or replace function public.haal_geschenk()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  adres text;
  bevestigd timestamptz;
  sleutel text;
  dev public.ontwikkelaars%rowtype;
  isdev boolean := false;
  rij public.geschenk_gekregen%rowtype;
  nieuw boolean := false;
begin
  if uid is null then
    raise exception 'niet ingelogd';
  end if;

  select lower(u.email), u.email_confirmed_at into adres, bevestigd from auth.users u where u.id = uid;
  -- Zonder door de aanbieder (Google) bevestigd adres geen geschenk.
  if adres is null or bevestigd is null then
    return jsonb_build_object('nieuw', false, 'soort', 'welkom', 'goud', 0, 'diamanten', 0, 'alles_gehaald', false);
  end if;
  sleutel := encode(sha256(convert_to(adres, 'UTF8')), 'hex');

  select * into rij from public.geschenk_gekregen where adres_hash = sleutel;
  if not found then
    select * into dev from public.ontwikkelaars where email = adres;
    isdev := found;
    if isdev then
      insert into public.geschenk_gekregen (adres_hash, soort, goud, diamanten, alles_gehaald)
        values (sleutel, 'ontwikkelaar', dev.goud, dev.diamanten, dev.alles_gehaald)
        on conflict (adres_hash) do nothing returning * into rij;
    else
      insert into public.geschenk_gekregen (adres_hash, soort, goud, diamanten, alles_gehaald)
        values (sleutel, 'welkom', 20000, 350, false)
        on conflict (adres_hash) do nothing returning * into rij;
    end if;
    nieuw := found;
    if not nieuw then
      select * into rij from public.geschenk_gekregen where adres_hash = sleutel;   -- een gelijktijdige aanvraag was ons voor
    end if;
  end if;

  return jsonb_build_object('nieuw', nieuw, 'soort', rij.soort, 'goud', rij.goud, 'diamanten', rij.diamanten, 'alles_gehaald', rij.alles_gehaald);
end;
$$;
revoke all on function public.haal_geschenk() from public, anon;
grant execute on function public.haal_geschenk() to authenticated;
