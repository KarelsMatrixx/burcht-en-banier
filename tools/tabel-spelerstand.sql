-- Aldervale 0.206.0: tabel voor de cloudsave. Plakken in Supabase > project aldervale > SQL Editor > Run.
create table public.spelerstand (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  stand jsonb not null,
  reserve jsonb,
  versie text,
  bijgewerkt timestamptz not null default now(),
  constraint stand_niet_te_groot check (pg_column_size(stand) < 3000000),
  constraint reserve_niet_te_groot check (reserve is null or pg_column_size(reserve) < 3000000)
);
comment on table public.spelerstand is 'Aldervale: de save van elke speler (localStorage-kopie). Alleen eigen rij via RLS.';

alter table public.spelerstand enable row level security;

create policy "eigen stand lezen" on public.spelerstand for select to authenticated using ((select auth.uid()) = user_id);
create policy "eigen stand maken" on public.spelerstand for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "eigen stand bijwerken" on public.spelerstand for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.spelerstand from anon;
grant select, insert, update on public.spelerstand to authenticated;

create or replace function public.wis_mijn_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'niet ingelogd';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.wis_mijn_account() from public, anon;
grant execute on function public.wis_mijn_account() to authenticated;
