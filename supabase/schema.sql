-- ============================================================================
-- ZAMBIA STORE — Schéma PostgreSQL / Supabase avec Row Level Security (RLS)
-- Conforme au Cahier des charges fonctionnel & technique (Section 7 & 9)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (lié à auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text,
  role text not null default 'client' check (role in ('client', 'content_manager', 'admin')),
  addresses jsonb not null default '[]'::jsonb,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. COLORS (Référentiel de couleurs avec noms commerciaux validés par l'admin)
create table if not exists public.colors (
  id uuid primary key default gen_random_uuid(),
  commercial_name text not null,
  hex_code text not null check (hex_code ~ '^#[0-9A-Fa-f]{6}$'),
  internal_ref text not null unique,
  status text not null default 'draft' check (status in ('draft', 'validated', 'published', 'archived')),
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  title_en text,
  description text not null,
  description_en text,
  category text not null check (category in ('classique', 'oversize', 'polo', 'capsule')),
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  base_price_cents integer not null check (base_price_cents >= 0),
  grammage_gsm integer not null default 210,
  featured boolean not null default false,
  validated_design boolean not null default true,
  images jsonb not null default '[]'::jsonb,
  seo jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. PRODUCT_VARIANTS (stock géré au niveau de la variante)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL')),
  color_id uuid not null references public.colors(id) on delete restrict,
  material text not null,
  style text not null check (style in ('col_rond', 'col_v', 'oversize', 'polo')),
  price_cents integer not null check (price_cents >= 0),
  stock integer not null default 0 check (stock >= 0),
  status text not null default 'active' check (status in ('active', 'out_of_stock', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color_id, material, style)
);

-- 5. CARTS & CART_ITEMS
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  custom_options jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. ORDERS & ORDER_ITEMS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  shipping_address jsonb not null,
  subtotal_cents integer not null,
  shipping_cents integer not null default 0,
  discount_cents integer not null default 0,
  total_cents integer not null,
  currency text not null default 'EUR',
  status text not null default 'en_attente_paiement' check (
    status in ('brouillon', 'en_attente_paiement', 'payee', 'en_preparation', 'expediee', 'livree', 'annulee', 'remboursee')
  ),
  payment_method text not null default 'demo_sandbox',
  tracking_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  internal_notes text not null default '',
  timeline jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_title text not null,
  sku text not null,
  options jsonb not null default '{}'::jsonb,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null
);

-- 7. PAYMENTS (Jamais de données de carte bancaire)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'sandbox',
  external_ref text not null,
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  amount_cents integer not null,
  currency text not null default 'EUR',
  created_at timestamptz not null default now()
);

-- 8. FAVORITES
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  session_id text,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Favoris applicatifs (IDs produits du store_state, synchronisés à la connexion client)
create table if not exists public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- 9. SUPPORT_TICKETS & MESSAGES (SAV)
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  order_reference text,
  user_id uuid references public.profiles(id) on delete set null,
  requester_name text not null,
  requester_email text not null,
  reason text not null,
  subject text not null,
  status text not null default 'nouveau' check (status in ('nouveau', 'en_cours', 'reponse_envoyee', 'cloture')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_role text not null check (sender_role in ('client', 'admin')),
  sender_name text not null,
  body text not null,
  attachments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 10. BLOG POSTS & TRANSLATIONS
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('classique', 'oversize', 'entretien', 'atelier')),
  published boolean not null default false,
  cover_accent text not null default '#C86D3B',
  reading_time_min integer not null default 4,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_translations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  lang text not null check (lang in ('fr', 'en')),
  title text not null,
  excerpt text not null,
  content text not null,
  seo_title text,
  seo_description text,
  unique (post_id, lang)
);

-- 11. CONSUMER_ANSWERS (Étude de consommation facultative avec consentement)
create table if not exists public.consumer_answers (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  motivation text not null,
  note text,
  consent_given boolean not null default true,
  created_at timestamptz not null default now()
);

-- 12. AUDIT_LOGS (Journal des actions sensibles du back-office)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.colors enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.favorites enable row level security;
alter table public.user_favorites enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.posts enable row level security;
alter table public.post_translations enable row level security;
alter table public.consumer_answers enable row level security;
alter table public.audit_logs enable row level security;

-- Helper function: is_admin()
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Helper function: is_content_manager_or_admin()
create or replace function public.is_content_manager_or_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'content_manager')
  );
$$;

-- Profiles: un client lit/modifie uniquement son profil; l'admin voit tout
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

-- Création automatique du profil à l'inscription Supabase Auth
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

-- Catalogue public (lecture publique des éléments publiés)
create policy "colors_public_read" on public.colors
  for select using (status = 'published' or public.is_admin());
create policy "colors_admin_write" on public.colors
  for all using (public.is_admin());

create policy "products_public_read" on public.products
  for select using (status = 'published' or public.is_content_manager_or_admin());
create policy "products_admin_write" on public.products
  for all using (public.is_admin());

create policy "variants_public_read" on public.product_variants
  for select using (status <> 'disabled' or public.is_admin());
create policy "variants_admin_write" on public.product_variants
  for all using (public.is_admin());

-- Commandes: un client ne consulte que ses propres commandes; l'admin gère tout
create policy "orders_select_own_or_admin" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
create policy "orders_insert_public" on public.orders
  for insert with check (true);
create policy "orders_admin_update" on public.orders
  for update using (public.is_admin());

create policy "order_items_select_own_or_admin" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- Favoris: uniquement ceux du client connecté
create policy "favorites_own_all" on public.favorites
  for all using (user_id = auth.uid() or public.is_admin());

drop policy if exists "user_favorites_own_all" on public.user_favorites;
create policy "user_favorites_own_all" on public.user_favorites
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Tickets SAV: propres tickets ou admin
create policy "tickets_select_own_or_admin" on public.support_tickets
  for select using (user_id = auth.uid() or public.is_admin());
create policy "tickets_insert_any" on public.support_tickets
  for insert with check (true);
create policy "tickets_admin_update" on public.support_tickets
  for update using (public.is_admin());

-- Blog: lecture publique des articles publiés; gestionnaire de contenu/admin pour l'écriture
create policy "posts_public_read" on public.posts
  for select using (published = true or public.is_content_manager_or_admin());
create policy "posts_editor_write" on public.posts
  for all using (public.is_content_manager_or_admin());

create policy "post_translations_public_read" on public.post_translations
  for select using (
    exists (select 1 from public.posts p where p.id = post_id and p.published = true)
    or public.is_content_manager_or_admin()
  );
create policy "post_translations_editor_write" on public.post_translations
  for all using (public.is_content_manager_or_admin());

-- Audit logs: admin uniquement
create policy "audit_logs_admin_only" on public.audit_logs
  for all using (public.is_admin());
