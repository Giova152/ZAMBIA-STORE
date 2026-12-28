-- ============================================================================
-- ZAMBIA STORE — Mise à niveau Auth clients / profils / favoris
-- À exécuter dans Supabase → SQL Editor si le projet Supabase existe déjà.
-- Idempotent : peut être relancé sans erreur.
-- ============================================================================

-- Favoris applicatifs (IDs produits du store_state)
create table if not exists public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.user_favorites enable row level security;

drop policy if exists "user_favorites_own_all" on public.user_favorites;
create policy "user_favorites_own_all" on public.user_favorites
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Un client connecté peut créer son propre profil
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());

-- Création automatique du profil à chaque inscription Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'client'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rattrapage des comptes Auth existants sans profil
insert into public.profiles (id, full_name, email, phone, role)
select
  u.id,
  coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), split_part(u.email, '@', 1)),
  u.email,
  nullif(u.raw_user_meta_data ->> 'phone', ''),
  'client'
from auth.users u
on conflict (id) do nothing;
