-- Aldervale 0.222.0: punten en scorebord. Plakken in Supabase > project aldervale > SQL Editor > Run.
-- De punten komen uit de bewaarde stand (public.spelerstand.stand). De server rekent ze zelf uit;
-- de telefoon stuurt geen score. Zelfde regels als js/punten.js (PUNTEN en PLAFOND): wie de een verandert,
-- verandert de ander ook.
--   campagnelevel 0-10 gewonnen: 100 | Standard-slagveld gewonnen: 50 | Endless: 10 per golf (beste per veld) | online duel gewonnen: 30
-- Op het bord: de zelfgekozen profielnaam en banier (uit de stand), nooit de Google-naam of het e-mailadres.

-- Tekst uit de stand veilig als jsonb lezen (een kapotte waarde mag het bord niet breken).
create or replace function public.stand_json(stand jsonb, sleutel text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  return (stand ->> sleutel)::jsonb;
exception when others then
  return null;
end;
$$;

create or replace function public.punten_van(stand jsonb)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  camp jsonb := public.stand_json(stand, 'burcht-banier.campagne');
  velden jsonb := public.stand_json(stand, 'burcht-banier.veldenGewonnen');
  rec jsonb := public.stand_json(stand, 'burcht-banier.endlessRecord');
  dw jsonb := public.stand_json(stand, 'burcht-banier.duelWinst');
  n_levels integer := 0;
  n_velden integer := 0;
  n_golven integer := 0;
  n_duels integer := 0;
begin
  if jsonb_typeof(camp -> 'klaar') = 'array' then
    select count(distinct (e #>> '{}')::numeric) into n_levels
    from jsonb_array_elements(camp -> 'klaar') e
    where jsonb_typeof(e) = 'number' and (e #>> '{}')::numeric in (0,1,2,3,4,5,6,7,8,9,10);
  end if;
  if jsonb_typeof(velden) = 'array' then
    select least(40, count(distinct e #>> '{}')) into n_velden
    from jsonb_array_elements(velden) e
    where jsonb_typeof(e) = 'string';
  end if;
  if jsonb_typeof(rec) = 'object' then
    select coalesce(sum(g), 0) into n_golven from (
      select greatest(0, least(300, floor((v #>> '{}')::numeric)))::integer as g
      from jsonb_each(rec) as x(k, v)
      where jsonb_typeof(v) = 'number'
      order by 1 desc
      limit 40
    ) t;
  end if;
  if jsonb_typeof(dw -> 'aantal') = 'number' then
    n_duels := greatest(0, least(1000, floor((dw ->> 'aantal')::numeric)))::integer;
  end if;
  return n_levels * 100 + n_velden * 50 + n_golven * 10 + n_duels * 30;
end;
$$;

-- Het bord: de beste spelers (standaard 50). Ook voor gasten (anon) te lezen, maar dan zonder "ik".
-- security definer: leest alle rijen van spelerstand, maar geeft alleen naam, banier en punten terug.
create or replace function public.scorebord(aantal integer default 50)
returns table (plaats integer, naam text, banier jsonb, punten integer, ik boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select s.user_id,
           nullif(left(btrim(regexp_replace(coalesce(public.stand_json(s.stand, 'burcht-banier.profiel') ->> 'naam', ''), '\s+', ' ', 'g')), 18), '') as naam,
           case when jsonb_typeof(public.stand_json(s.stand, 'burcht-banier.profiel') -> 'banier') = 'object'
                then public.stand_json(s.stand, 'burcht-banier.profiel') -> 'banier' end as banier,
           public.punten_van(s.stand) as punten,
           s.bijgewerkt
    from public.spelerstand s
  ), r as (
    select *, (rank() over (order by punten desc))::integer as plaats from p where punten > 0
  )
  select r.plaats, coalesce(r.naam, 'Nameless knight'), r.banier, r.punten, coalesce(r.user_id = (select auth.uid()), false) as ik
  from r
  where r.plaats <= greatest(1, least(coalesce(aantal, 50), 200)) or r.user_id = (select auth.uid())
  order by r.plaats, r.bijgewerkt;
$$;

revoke all on function public.stand_json(jsonb, text) from public, anon, authenticated;
revoke all on function public.punten_van(jsonb) from public, anon, authenticated;
revoke all on function public.scorebord(integer) from public;
grant execute on function public.scorebord(integer) to anon, authenticated;
