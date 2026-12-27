-- >>> FILE: 0001_upscycle_schema.sql <<<
-- =============================================================================
-- UPSCYCLE â€” MIGRATION 0001: CORE RELATIONAL SCHEMA
-- Existing Supabase Project: ddxuxndirhdtpeoyudfj
--
-- SAFETY NOTE:
-- All tables are prefixed with `upscycle_` to preserve existing tables from
-- previous projects on this Supabase instance (e.g. `profiles`, `lots`, `bids`).
-- Do NOT drop or alter any non-upscycle tables.
--
-- Money uses NUMERIC(12,2) throughout to avoid floating-point errors.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Helper: updated_at trigger
create or replace function public.upscycle_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 1. IDENTITY, SCHOOLS, GUARDIANS & RBAC
-- =============================================================================

create table if not exists public.upscycle_schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  email_domain text,
  address text,
  thrift_room_location text,
  thrift_room_hours text,
  currency_code text not null default 'INR',
  currency_symbol text not null default 'â‚¹',
  is_private boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid references public.upscycle_schools(id) on delete set null,
  email text not null,
  full_name text not null default '',
  grade_or_department text,
  student_identifier text,
  avatar_url text,
  is_minor boolean not null default true,
  account_status text not null default 'pending_verification'
    check (account_status in ('pending_verification', 'active', 'suspended', 'deletion_requested')),
  community_verified boolean not null default false,
  community_verified_at timestamptz,
  guardian_consent_required boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_upscycle_profiles_school on public.upscycle_profiles(school_id);
create index if not exists idx_upscycle_profiles_status on public.upscycle_profiles(account_status);

create table if not exists public.upscycle_guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  relationship text not null default 'Parent / Legal Guardian',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_guardian_consents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.upscycle_profiles(id) on delete cascade,
  guardian_id uuid not null references public.upscycle_guardians(id) on delete cascade,
  consent_type text not null check (consent_type in ('marketplace_participation', 'seller_payout', 'minor_account')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'revoked')),
  approved_at timestamptz,
  revoked_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  unique (student_id, guardian_id, consent_type)
);

create table if not exists public.upscycle_school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.upscycle_schools(id) on delete cascade,
  user_id uuid not null references public.upscycle_profiles(id) on delete cascade,
  membership_type text not null default 'student'
    check (membership_type in ('student', 'faculty', 'staff', 'guardian', 'admin')),
  verification_code text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'revoked')),
  verified_by uuid references public.upscycle_profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (school_id, user_id)
);

create table if not exists public.upscycle_roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in (
    'super_admin',
    'school_admin',
    'inventory_operator',
    'verification_operator',
    'pos_operator',
    'seller',
    'buyer',
    'guardian'
  )),
  name text not null,
  description text,
  is_staff boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_permissions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  module text not null,
  description text
);

create table if not exists public.upscycle_role_permissions (
  role_id uuid not null references public.upscycle_roles(id) on delete cascade,
  permission_id uuid not null references public.upscycle_permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.upscycle_user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.upscycle_profiles(id) on delete cascade,
  role_id uuid not null references public.upscycle_roles(id) on delete cascade,
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  assigned_by uuid references public.upscycle_profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  unique (user_id, role_id)
);

create index if not exists idx_upscycle_user_roles_user on public.upscycle_user_roles(user_id);

-- =============================================================================
-- 2. DYNAMIC CATEGORIES, ATTRIBUTES, INSPECTION TEMPLATES & PROHIBITED RULES
-- =============================================================================

create table if not exists public.upscycle_categories (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  icon_name text default 'Package',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  default_commission_rate numeric(5,2) check (default_commission_rate is null or (default_commission_rate >= 0 and default_commission_rate <= 50)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.upscycle_categories(id) on delete cascade,
  name text not null,
  slug text not null,
  description text default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (category_id, slug)
);

create table if not exists public.upscycle_category_attributes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.upscycle_categories(id) on delete cascade,
  name text not null,
  slug text not null,
  field_type text not null check (field_type in (
    'text', 'number', 'select', 'multiselect', 'boolean', 'date', 'measurement', 'structured'
  )),
  options jsonb not null default '[]'::jsonb,
  unit text,
  placeholder text,
  is_required boolean not null default false,
  is_filterable boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, slug)
);

create table if not exists public.upscycle_category_inspection_templates (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.upscycle_categories(id) on delete cascade,
  name text not null,
  description text,
  checklist jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_prohibited_products (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  name text not null,
  category_label text not null,
  reason text not null,
  severity text not null default 'block' check (severity in ('block', 'flag_for_review')),
  is_active boolean not null default true,
  created_by uuid references public.upscycle_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_prohibited_keywords (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  keyword text not null unique,
  action text not null default 'flag' check (action in ('flag', 'block')),
  reason text not null default 'Matches restricted or prohibited policy rule',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 3. PRODUCTS, IMAGES, ATTRIBUTES, ASSESSMENTS & INSPECTIONS
-- =============================================================================

create table if not exists public.upscycle_products (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete set null,
  seller_id uuid not null references public.upscycle_profiles(id) on delete cascade,
  category_id uuid not null references public.upscycle_categories(id) on delete restrict,
  subcategory_id uuid references public.upscycle_subcategories(id) on delete set null,
  listing_code text not null unique,
  title text not null check (char_length(trim(title)) >= 3),
  slug text not null unique,
  brand text,
  model text,
  description text not null check (char_length(trim(description)) >= 10),
  condition_declared text not null check (condition_declared in ('new_unused', 'like_new', 'good', 'fair', 'poor')),
  seller_quality_rating integer not null check (seller_quality_rating between 1 and 5),
  verifier_quality_rating integer check (verifier_quality_rating is null or verifier_quality_rating between 1 and 5),
  verifier_rating_agreement text check (verifier_rating_agreement is null or verifier_rating_agreement in ('agree', 'adjusted', 'disagree')),
  defects_disclosure jsonb not null default '[]'::jsonb,
  defect_notes text default '',
  accessories_included text default '',
  asking_price numeric(12,2) not null check (asking_price > 0),
  display_price numeric(12,2) check (display_price is null or display_price >= asking_price),
  commission_rate_preview numeric(5,2),
  ownership_declared boolean not null default false,
  deposit_confirmed boolean not null default false,
  verification_status text not null default 'pending_deposit'
    check (verification_status in ('draft', 'pending_deposit', 'received', 'under_verification', 'approved', 'approved_with_corrections', 'rejected', 'further_review')),
  moderation_status text not null default 'clear'
    check (moderation_status in ('clear', 'flagged', 'blocked', 'reviewed')),
  moderation_reason text,
  status text not null default 'draft'
    check (status in ('draft', 'awaiting_deposit', 'received', 'awaiting_verification', 'under_verification', 'approved', 'available', 'reserved', 'sold', 'awaiting_handover', 'returned_to_seller', 'archived', 'rejected')),
  is_featured boolean not null default false,
  is_unique_find boolean not null default false,
  is_demo boolean not null default false,
  published_at timestamptz,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_upscycle_products_status on public.upscycle_products(status);
create index if not exists idx_upscycle_products_category on public.upscycle_products(category_id);
create index if not exists idx_upscycle_products_seller on public.upscycle_products(seller_id);
create index if not exists idx_upscycle_products_published on public.upscycle_products(published_at desc) where status = 'available';
create index if not exists idx_upscycle_products_search on public.upscycle_products
  using gin (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(brand,'') || ' ' || coalesce(model,'')));

create table if not exists public.upscycle_product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.upscycle_products(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  alt_text text default '',
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  is_verifier_photo boolean not null default false,
  file_size_bytes integer,
  mime_type text,
  created_at timestamptz not null default now()
);

create index if not exists idx_upscycle_product_images_product on public.upscycle_product_images(product_id, sort_order);

create table if not exists public.upscycle_product_attributes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.upscycle_products(id) on delete cascade,
  attribute_id uuid references public.upscycle_category_attributes(id) on delete set null,
  attribute_name text not null,
  attribute_value text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_upscycle_product_attrs_product on public.upscycle_product_attributes(product_id);

create table if not exists public.upscycle_product_condition_assessments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.upscycle_products(id) on delete cascade,
  assessor_id uuid references public.upscycle_profiles(id) on delete set null,
  assessor_type text not null check (assessor_type in ('seller', 'verifier')),
  rating integer not null check (rating between 1 and 5),
  condition_label text not null check (condition_label in ('new_unused', 'like_new', 'good', 'fair', 'poor')),
  agreement_with_seller text check (agreement_with_seller is null or agreement_with_seller in ('agree', 'adjusted', 'disagree')),
  defects jsonb not null default '[]'::jsonb,
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_product_inspections (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.upscycle_products(id) on delete cascade,
  template_id uuid references public.upscycle_category_inspection_templates(id) on delete set null,
  inspector_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  identity_verified boolean not null default false,
  condition_checked boolean not null default false,
  functionality_checked boolean not null default false,
  completeness_checked boolean not null default false,
  photo_accuracy_checked boolean not null default false,
  description_accuracy_checked boolean not null default false,
  defects_found jsonb not null default '[]'::jsonb,
  checklist_results jsonb not null default '[]'::jsonb,
  seller_rating_agreement text not null check (seller_rating_agreement in ('agree', 'adjusted', 'disagree')),
  verifier_rating integer not null check (verifier_rating between 1 and 5),
  outcome text not null check (outcome in ('approved', 'approved_with_corrections', 'rejected', 'further_review')),
  notes text default '',
  internal_notes text default '',
  inspected_at timestamptz not null default now()
);

create table if not exists public.upscycle_listing_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.upscycle_products(id) on delete cascade,
  reporter_id uuid references public.upscycle_profiles(id) on delete set null,
  reason text not null,
  details text default '',
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_notes text,
  resolved_by uuid references public.upscycle_profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 4. THRIFT ROOM INVENTORY
-- =============================================================================

create table if not exists public.upscycle_inventory_locations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  code text not null unique,
  room text not null,
  shelf text not null,
  cabinet text,
  section text,
  description text default '',
  capacity integer default 50,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_inventory_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  product_id uuid not null unique references public.upscycle_products(id) on delete cascade,
  seller_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  inventory_code text not null unique,
  qr_payload text not null unique,
  location_id uuid references public.upscycle_inventory_locations(id) on delete set null,
  received_by uuid references public.upscycle_profiles(id) on delete set null,
  received_at timestamptz,
  intake_condition text,
  intake_notes text default '',
  accessories_received text default '',
  status text not null default 'awaiting_deposit'
    check (status in ('awaiting_deposit', 'received', 'awaiting_verification', 'under_verification', 'approved', 'available', 'reserved', 'sold', 'awaiting_handover', 'returned_to_seller', 'archived', 'missing')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_upscycle_inventory_status on public.upscycle_inventory_items(status);
create index if not exists idx_upscycle_inventory_location on public.upscycle_inventory_items(location_id);

create table if not exists public.upscycle_inventory_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references public.upscycle_inventory_items(id) on delete cascade,
  from_location_id uuid references public.upscycle_inventory_locations(id) on delete set null,
  to_location_id uuid references public.upscycle_inventory_locations(id) on delete set null,
  from_status text,
  to_status text not null,
  reason text not null default '',
  performed_by uuid references public.upscycle_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_upscycle_inv_movements_item on public.upscycle_inventory_movements(inventory_item_id, created_at desc);

-- =============================================================================
-- 5. COMMISSION ENGINE (CONFIGURABLE, SNAPSHOTTED)
-- =============================================================================

create table if not exists public.upscycle_commission_rules (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  category_id uuid references public.upscycle_categories(id) on delete cascade,
  name text not null,
  rate_percent numeric(5,2) not null check (rate_percent >= 0 and rate_percent <= 50),
  minimum_fee numeric(12,2) not null default 0 check (minimum_fee >= 0),
  is_global_default boolean not null default false,
  is_active boolean not null default true,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  created_by uuid references public.upscycle_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_commission_rule_history (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid references public.upscycle_commission_rules(id) on delete set null,
  category_id uuid references public.upscycle_categories(id) on delete set null,
  previous_rate_percent numeric(5,2),
  new_rate_percent numeric(5,2) not null,
  previous_minimum_fee numeric(12,2),
  new_minimum_fee numeric(12,2) not null default 0,
  change_reason text default '',
  changed_by uuid references public.upscycle_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 6. ORDERS, RESERVATIONS, PAYMENTS, REFUNDS, SETTLEMENTS & CASH RECONCILIATION
-- =============================================================================

create table if not exists public.upscycle_reservations (
  id uuid primary key default gen_random_uuid(),
  reservation_code text not null unique,
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  product_id uuid not null references public.upscycle_products(id) on delete restrict,
  inventory_item_id uuid references public.upscycle_inventory_items(id) on delete restrict,
  buyer_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  seller_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  seller_asking_price numeric(12,2) not null check (seller_asking_price > 0),
  commission_rate_snapshot numeric(5,2) not null,
  commission_amount numeric(12,2) not null,
  total_price numeric(12,2) not null,
  status text not null default 'active'
    check (status in ('active', 'converted', 'cancelled', 'expired', 'declined')),
  expires_at timestamptz not null,
  cancelled_at timestamptz,
  cancellation_reason text,
  viewing_instructions text default 'Visit the campus thrift room with your Reservation ID during open hours.',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Only ONE active reservation allowed per product at any instant
create unique index if not exists idx_upscycle_one_active_reservation_per_product
  on public.upscycle_reservations(product_id) where status = 'active';

create table if not exists public.upscycle_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  buyer_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  reservation_id uuid references public.upscycle_reservations(id) on delete set null,
  channel text not null check (channel in ('online', 'in_person_pos')),
  payment_method text not null check (payment_method in ('online_gateway', 'sandbox', 'cash', 'upi_pos', 'card_pos')),
  subtotal_seller_amount numeric(12,2) not null check (subtotal_seller_amount >= 0),
  commission_total numeric(12,2) not null check (commission_total >= 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  amount_received numeric(12,2),
  change_given numeric(12,2),
  currency text not null default 'INR',
  status text not null default 'pending'
    check (status in ('pending', 'awaiting_payment', 'paid', 'completed', 'cancelled', 'failed', 'refunded', 'partially_refunded')),
  idempotency_key text unique,
  processed_by uuid references public.upscycle_profiles(id) on delete set null,
  paid_at timestamptz,
  notes text default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_upscycle_orders_buyer on public.upscycle_orders(buyer_id, created_at desc);
create index if not exists idx_upscycle_orders_status on public.upscycle_orders(status);

create table if not exists public.upscycle_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.upscycle_orders(id) on delete cascade,
  product_id uuid not null references public.upscycle_products(id) on delete restrict,
  inventory_item_id uuid references public.upscycle_inventory_items(id) on delete restrict,
  seller_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  product_title_snapshot text not null,
  category_name_snapshot text not null default '',
  seller_asking_price numeric(12,2) not null,
  commission_rate_snapshot numeric(5,2) not null,
  commission_rule_id_snapshot uuid references public.upscycle_commission_rules(id) on delete set null,
  commission_amount numeric(12,2) not null,
  buyer_line_total numeric(12,2) not null,
  seller_net_payable numeric(12,2) not null,
  deductions numeric(12,2) not null default 0,
  settlement_status text not null default 'unsettled'
    check (settlement_status in ('unsettled', 'included_in_settlement', 'paid', 'held', 'reversed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_upscycle_order_items_seller on public.upscycle_order_items(seller_id);
create index if not exists idx_upscycle_order_items_order on public.upscycle_order_items(order_id);

create table if not exists public.upscycle_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.upscycle_orders(id) on delete cascade,
  provider text not null default 'sandbox' check (provider in ('sandbox', 'razorpay', 'cashfree', 'cash', 'in_person_digital')),
  provider_order_id text,
  provider_payment_id text,
  idempotency_key text unique,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'INR',
  status text not null default 'created'
    check (status in ('created', 'pending', 'authorized', 'captured', 'failed', 'cancelled', 'refunded')),
  metadata jsonb not null default '{}'::jsonb,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.upscycle_payments(id) on delete set null,
  provider text not null,
  event_id text not null unique,
  event_type text not null,
  signature_valid boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  processed boolean not null default false,
  processed_at timestamptz,
  error_message text,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_refunds (
  id uuid primary key default gen_random_uuid(),
  refund_number text not null unique,
  order_id uuid not null references public.upscycle_orders(id) on delete restrict,
  payment_id uuid references public.upscycle_payments(id) on delete set null,
  dispute_id uuid,
  amount numeric(12,2) not null check (amount > 0),
  method text not null check (method in ('online_reversal', 'sandbox', 'cash')),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'processed', 'rejected', 'failed')),
  provider_refund_id text,
  approved_by uuid references public.upscycle_profiles(id) on delete set null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_settlements (
  id uuid primary key default gen_random_uuid(),
  settlement_number text not null unique,
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  seller_id uuid not null references public.upscycle_profiles(id) on delete restrict,
  guardian_id uuid references public.upscycle_guardians(id) on delete set null,
  gross_amount numeric(12,2) not null check (gross_amount >= 0),
  commission_deducted numeric(12,2) not null default 0,
  adjustments numeric(12,2) not null default 0,
  net_payable numeric(12,2) not null check (net_payable >= 0),
  payout_method text not null default 'recorded_bank_transfer'
    check (payout_method in ('recorded_bank_transfer', 'recorded_cash', 'provider_payout', 'guardian_settlement')),
  external_reference text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'processing', 'paid', 'on_hold', 'failed', 'cancelled')),
  notes text default '',
  authorized_by uuid references public.upscycle_profiles(id) on delete set null,
  paid_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_settlement_events (
  id uuid primary key default gen_random_uuid(),
  settlement_id uuid not null references public.upscycle_settlements(id) on delete cascade,
  previous_status text,
  new_status text not null,
  note text default '',
  actor_id uuid references public.upscycle_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_cash_transactions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  order_id uuid references public.upscycle_orders(id) on delete restrict,
  refund_id uuid references public.upscycle_refunds(id) on delete restrict,
  transaction_type text not null check (transaction_type in ('opening_float', 'cash_sale', 'cash_refund', 'adjustment', 'bank_deposit')),
  amount numeric(12,2) not null,
  reference text not null,
  notes text default '',
  recorded_by uuid not null references public.upscycle_profiles(id) on delete restrict,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.upscycle_cash_reconciliations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  reconciliation_date date not null unique,
  opening_balance numeric(12,2) not null default 0,
  cash_sales numeric(12,2) not null default 0,
  cash_refunds numeric(12,2) not null default 0,
  adjustments numeric(12,2) not null default 0,
  deposits_transfers numeric(12,2) not null default 0,
  expected_closing_balance numeric(12,2) not null default 0,
  actual_closing_balance numeric(12,2) not null default 0,
  difference numeric(12,2) not null default 0,
  status text not null default 'draft' check (status in ('draft', 'confirmed', 'flagged')),
  notes text default '',
  confirmed_by uuid references public.upscycle_profiles(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 7. DISPUTES, NOTIFICATIONS, WISHLISTS, AUDIT LOGS & PLATFORM SETTINGS
-- =============================================================================

create table if not exists public.upscycle_disputes (
  id uuid primary key default gen_random_uuid(),
  dispute_number text not null unique,
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  order_id uuid references public.upscycle_orders(id) on delete set null,
  product_id uuid references public.upscycle_products(id) on delete set null,
  raised_by uuid not null references public.upscycle_profiles(id) on delete restrict,
  reason text not null check (reason in (
    'product_mismatch', 'undisclosed_defects', 'incorrect_description',
    'damaged_item', 'lost_item', 'payment_issue', 'duplicate_transaction',
    'seller_cancellation', 'buyer_cancellation', 'refund_request'
  )),
  description text not null,
  evidence_urls text[] not null default '{}',
  status text not null default 'open' check (status in ('open', 'under_review', 'awaiting_info', 'resolved_refund', 'resolved_no_refund', 'closed')),
  internal_notes text default '',
  decision_summary text default '',
  assigned_to uuid references public.upscycle_profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.upscycle_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.upscycle_profiles(id) on delete cascade,
  category text not null default 'system' check (category in ('listing', 'verification', 'order', 'reservation', 'payment', 'settlement', 'dispute', 'system')),
  title text not null,
  body text not null,
  link_url text,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_upscycle_notifications_user on public.upscycle_notifications(user_id, is_read, created_at desc);

create table if not exists public.upscycle_wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.upscycle_profiles(id) on delete cascade,
  product_id uuid not null references public.upscycle_products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.upscycle_audit_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete set null,
  actor_id uuid references public.upscycle_profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  previous_state jsonb,
  new_state jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_upscycle_audit_logs_created on public.upscycle_audit_logs(created_at desc);
create index if not exists idx_upscycle_audit_logs_entity on public.upscycle_audit_logs(entity_type, entity_id);

create table if not exists public.upscycle_platform_settings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.upscycle_schools(id) on delete cascade,
  setting_key text not null unique,
  setting_value jsonb not null default '{}'::jsonb,
  description text default '',
  updated_by uuid references public.upscycle_profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 8. UPDATED_AT TRIGGERS
-- =============================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'upscycle_schools',
    'upscycle_profiles',
    'upscycle_guardians',
    'upscycle_categories',
    'upscycle_category_inspection_templates',
    'upscycle_products',
    'upscycle_inventory_items',
    'upscycle_commission_rules',
    'upscycle_reservations',
    'upscycle_orders',
    'upscycle_payments',
    'upscycle_settlements',
    'upscycle_cash_reconciliations',
    'upscycle_disputes'
  ] loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I', t, t);
    execute format('create trigger trg_%s_updated_at before update on public.%I for each row execute function public.upscycle_set_updated_at()', t, t);
  end loop;
end;
$$;


-- >>> FILE: 0002_upscycle_rls_and_storage.sql <<<
-- =============================================================================
-- UPSCYCLE â€” MIGRATION 0002: ROW LEVEL SECURITY & STORAGE
-- Existing Supabase Project: ddxuxndirhdtpeoyudfj
-- Non-destructive: only configures `upscycle_*` tables and `upscycle-media` bucket.
-- =============================================================================

-- Helper functions (SECURITY DEFINER to avoid recursive RLS)
create or replace function public.upscycle_has_role(p_role_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.upscycle_user_roles ur
    join public.upscycle_roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.slug = p_role_slug
  );
$$;

create or replace function public.upscycle_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.upscycle_user_roles ur
    join public.upscycle_roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.slug in ('super_admin', 'school_admin')
  );
$$;

create or replace function public.upscycle_is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.upscycle_user_roles ur
    join public.upscycle_roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.is_staff = true
  );
$$;

create or replace function public.upscycle_can_verify()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.upscycle_user_roles ur
    join public.upscycle_roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.slug in ('super_admin', 'school_admin', 'verification_operator', 'inventory_operator')
  );
$$;

create or replace function public.upscycle_can_operate_pos()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.upscycle_user_roles ur
    join public.upscycle_roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.slug in ('super_admin', 'school_admin', 'pos_operator')
  );
$$;

-- Enable RLS on all upscycle_* tables
alter table public.upscycle_schools enable row level security;
alter table public.upscycle_profiles enable row level security;
alter table public.upscycle_guardians enable row level security;
alter table public.upscycle_guardian_consents enable row level security;
alter table public.upscycle_school_memberships enable row level security;
alter table public.upscycle_roles enable row level security;
alter table public.upscycle_permissions enable row level security;
alter table public.upscycle_role_permissions enable row level security;
alter table public.upscycle_user_roles enable row level security;
alter table public.upscycle_categories enable row level security;
alter table public.upscycle_subcategories enable row level security;
alter table public.upscycle_category_attributes enable row level security;
alter table public.upscycle_category_inspection_templates enable row level security;
alter table public.upscycle_prohibited_products enable row level security;
alter table public.upscycle_prohibited_keywords enable row level security;
alter table public.upscycle_products enable row level security;
alter table public.upscycle_product_images enable row level security;
alter table public.upscycle_product_attributes enable row level security;
alter table public.upscycle_product_condition_assessments enable row level security;
alter table public.upscycle_product_inspections enable row level security;
alter table public.upscycle_listing_reports enable row level security;
alter table public.upscycle_inventory_locations enable row level security;
alter table public.upscycle_inventory_items enable row level security;
alter table public.upscycle_inventory_movements enable row level security;
alter table public.upscycle_commission_rules enable row level security;
alter table public.upscycle_commission_rule_history enable row level security;
alter table public.upscycle_reservations enable row level security;
alter table public.upscycle_orders enable row level security;
alter table public.upscycle_order_items enable row level security;
alter table public.upscycle_payments enable row level security;
alter table public.upscycle_payment_events enable row level security;
alter table public.upscycle_refunds enable row level security;
alter table public.upscycle_settlements enable row level security;
alter table public.upscycle_settlement_events enable row level security;
alter table public.upscycle_cash_transactions enable row level security;
alter table public.upscycle_cash_reconciliations enable row level security;
alter table public.upscycle_disputes enable row level security;
alter table public.upscycle_notifications enable row level security;
alter table public.upscycle_wishlists enable row level security;
alter table public.upscycle_audit_logs enable row level security;
alter table public.upscycle_platform_settings enable row level security;

-- SCHOOLS
create policy "upscycle_schools_read" on public.upscycle_schools for select using (true);
create policy "upscycle_schools_admin_all" on public.upscycle_schools for all using (public.upscycle_is_admin());

-- PROFILES (no public student directory!)
create policy "upscycle_profiles_self_select" on public.upscycle_profiles for select using (auth.uid() = id or public.upscycle_is_staff());
create policy "upscycle_profiles_self_insert" on public.upscycle_profiles for insert with check (auth.uid() = id);
create policy "upscycle_profiles_self_update" on public.upscycle_profiles for update using (auth.uid() = id)
  with check (auth.uid() = id);
create policy "upscycle_profiles_admin_all" on public.upscycle_profiles for all using (public.upscycle_is_admin());

-- GUARDIANS & CONSENTS
create policy "upscycle_guardians_own_or_admin" on public.upscycle_guardians for select
  using (user_id = auth.uid() or public.upscycle_is_admin());
create policy "upscycle_guardians_admin_all" on public.upscycle_guardians for all using (public.upscycle_is_admin());

create policy "upscycle_consents_own_or_admin" on public.upscycle_guardian_consents for select
  using (student_id = auth.uid() or public.upscycle_is_admin());
create policy "upscycle_consents_admin_all" on public.upscycle_guardian_consents for all using (public.upscycle_is_admin());

-- MEMBERSHIPS & RBAC
create policy "upscycle_memberships_self_or_admin" on public.upscycle_school_memberships for select
  using (user_id = auth.uid() or public.upscycle_is_admin());
create policy "upscycle_memberships_admin_all" on public.upscycle_school_memberships for all using (public.upscycle_is_admin());

create policy "upscycle_roles_read" on public.upscycle_roles for select using (true);
create policy "upscycle_permissions_staff_read" on public.upscycle_permissions for select using (public.upscycle_is_staff());
create policy "upscycle_role_perms_staff_read" on public.upscycle_role_permissions for select using (public.upscycle_is_staff());
create policy "upscycle_user_roles_self_or_admin" on public.upscycle_user_roles for select
  using (user_id = auth.uid() or public.upscycle_is_admin());
create policy "upscycle_user_roles_admin_all" on public.upscycle_user_roles for all using (public.upscycle_is_admin());

-- CATEGORIES & ATTRIBUTES (public catalog metadata)
create policy "upscycle_categories_read" on public.upscycle_categories for select using (is_active = true or public.upscycle_is_staff());
create policy "upscycle_categories_admin_all" on public.upscycle_categories for all using (public.upscycle_is_admin());

create policy "upscycle_subcategories_read" on public.upscycle_subcategories for select using (is_active = true or public.upscycle_is_staff());
create policy "upscycle_subcategories_admin_all" on public.upscycle_subcategories for all using (public.upscycle_is_admin());

create policy "upscycle_cat_attrs_read" on public.upscycle_category_attributes for select using (true);
create policy "upscycle_cat_attrs_admin_all" on public.upscycle_category_attributes for all using (public.upscycle_is_admin());

create policy "upscycle_insp_templates_read" on public.upscycle_category_inspection_templates for select using (public.upscycle_is_staff());
create policy "upscycle_insp_templates_admin_all" on public.upscycle_category_inspection_templates for all using (public.upscycle_is_admin());

create policy "upscycle_prohibited_read" on public.upscycle_prohibited_products for select using (is_active = true or public.upscycle_is_staff());
create policy "upscycle_prohibited_admin_all" on public.upscycle_prohibited_products for all using (public.upscycle_is_admin());

create policy "upscycle_keywords_read" on public.upscycle_prohibited_keywords for select using (public.upscycle_is_staff());
create policy "upscycle_keywords_admin_all" on public.upscycle_prohibited_keywords for all using (public.upscycle_is_admin());

-- PRODUCTS (only approved/available/reserved/sold visible publicly; drafts only to owner & staff)
create policy "upscycle_products_read" on public.upscycle_products for select
  using (
    status in ('available', 'reserved', 'sold', 'awaiting_handover')
    or seller_id = auth.uid()
    or public.upscycle_is_staff()
  );
create policy "upscycle_products_seller_insert" on public.upscycle_products for insert
  with check (seller_id = auth.uid());
create policy "upscycle_products_seller_update" on public.upscycle_products for update
  using (
    (seller_id = auth.uid() and status in ('draft', 'awaiting_deposit', 'rejected'))
    or public.upscycle_is_staff()
  );
create policy "upscycle_products_admin_delete" on public.upscycle_products for delete
  using (public.upscycle_is_admin() or (seller_id = auth.uid() and status = 'draft'));

create policy "upscycle_product_images_read" on public.upscycle_product_images for select using (true);
create policy "upscycle_product_images_insert" on public.upscycle_product_images for insert
  with check (
    exists (
      select 1 from public.upscycle_products p
      where p.id = product_id and (p.seller_id = auth.uid() or public.upscycle_is_staff())
    )
  );
create policy "upscycle_product_images_delete" on public.upscycle_product_images for delete
  using (
    exists (
      select 1 from public.upscycle_products p
      where p.id = product_id and (p.seller_id = auth.uid() or public.upscycle_is_staff())
    )
  );

create policy "upscycle_product_attrs_read" on public.upscycle_product_attributes for select using (true);
create policy "upscycle_product_attrs_insert" on public.upscycle_product_attributes for insert
  with check (
    exists (
      select 1 from public.upscycle_products p
      where p.id = product_id and (p.seller_id = auth.uid() or public.upscycle_is_staff())
    )
  );

create policy "upscycle_assessments_read" on public.upscycle_product_condition_assessments for select using (true);
create policy "upscycle_assessments_insert" on public.upscycle_product_condition_assessments for insert
  with check (assessor_id = auth.uid() or public.upscycle_can_verify());

create policy "upscycle_inspections_read" on public.upscycle_product_inspections for select
  using (
    public.upscycle_is_staff()
    or exists (
      select 1 from public.upscycle_products p
      where p.id = product_id and (p.seller_id = auth.uid() or p.status in ('available', 'reserved', 'sold'))
    )
  );
create policy "upscycle_inspections_insert" on public.upscycle_product_inspections for insert
  with check (public.upscycle_can_verify());

create policy "upscycle_reports_insert" on public.upscycle_listing_reports for insert with check (auth.uid() is not null);
create policy "upscycle_reports_read" on public.upscycle_listing_reports for select using (reporter_id = auth.uid() or public.upscycle_is_staff());
create policy "upscycle_reports_admin_update" on public.upscycle_listing_reports for update using (public.upscycle_is_admin());

-- INVENTORY
create policy "upscycle_locations_staff_read" on public.upscycle_inventory_locations for select using (public.upscycle_is_staff());
create policy "upscycle_locations_admin_all" on public.upscycle_inventory_locations for all using (public.upscycle_is_admin());

create policy "upscycle_inventory_read" on public.upscycle_inventory_items for select
  using (seller_id = auth.uid() or public.upscycle_is_staff());
create policy "upscycle_inventory_staff_all" on public.upscycle_inventory_items for all
  using (public.upscycle_can_verify() or public.upscycle_is_admin());

create policy "upscycle_movements_staff_read" on public.upscycle_inventory_movements for select using (public.upscycle_is_staff());
create policy "upscycle_movements_staff_insert" on public.upscycle_inventory_movements for insert with check (public.upscycle_is_staff());

-- COMMISSION RULES (readable for transparent pricing; writable ONLY by admin)
create policy "upscycle_commission_read" on public.upscycle_commission_rules for select using (is_active = true or public.upscycle_is_admin());
create policy "upscycle_commission_admin_all" on public.upscycle_commission_rules for all using (public.upscycle_is_admin());
create policy "upscycle_commission_history_admin" on public.upscycle_commission_rule_history for select using (public.upscycle_is_admin());

-- RESERVATIONS
create policy "upscycle_reservations_select" on public.upscycle_reservations for select
  using (buyer_id = auth.uid() or seller_id = auth.uid() or public.upscycle_is_staff());
create policy "upscycle_reservations_insert" on public.upscycle_reservations for insert
  with check (buyer_id = auth.uid());
create policy "upscycle_reservations_update" on public.upscycle_reservations for update
  using (buyer_id = auth.uid() or public.upscycle_is_staff());

-- ORDERS & PAYMENTS (writes go through server API / atomic RPCs)
create policy "upscycle_orders_select" on public.upscycle_orders for select
  using (buyer_id = auth.uid() or public.upscycle_is_staff());
create policy "upscycle_orders_admin_all" on public.upscycle_orders for all using (public.upscycle_is_admin());

create policy "upscycle_order_items_select" on public.upscycle_order_items for select
  using (
    seller_id = auth.uid()
    or public.upscycle_is_staff()
    or exists (select 1 from public.upscycle_orders o where o.id = order_id and o.buyer_id = auth.uid())
  );

create policy "upscycle_payments_select" on public.upscycle_payments for select
  using (
    public.upscycle_is_staff()
    or exists (select 1 from public.upscycle_orders o where o.id = order_id and o.buyer_id = auth.uid())
  );

create policy "upscycle_payment_events_admin" on public.upscycle_payment_events for select using (public.upscycle_is_admin());
create policy "upscycle_refunds_select" on public.upscycle_refunds for select
  using (
    public.upscycle_is_staff()
    or exists (select 1 from public.upscycle_orders o where o.id = order_id and o.buyer_id = auth.uid())
  );

-- SETTLEMENTS & CASH (strictly private!)
create policy "upscycle_settlements_select" on public.upscycle_settlements for select
  using (seller_id = auth.uid() or public.upscycle_is_admin());
create policy "upscycle_settlements_admin_all" on public.upscycle_settlements for all using (public.upscycle_is_admin());

create policy "upscycle_settlement_events_select" on public.upscycle_settlement_events for select
  using (
    public.upscycle_is_admin()
    or exists (select 1 from public.upscycle_settlements s where s.id = settlement_id and s.seller_id = auth.uid())
  );

create policy "upscycle_cash_tx_staff" on public.upscycle_cash_transactions for select using (public.upscycle_can_operate_pos() or public.upscycle_is_admin());
create policy "upscycle_cash_tx_insert" on public.upscycle_cash_transactions for insert with check (public.upscycle_can_operate_pos() or public.upscycle_is_admin());
create policy "upscycle_cash_recon_admin" on public.upscycle_cash_reconciliations for all using (public.upscycle_is_admin() or public.upscycle_can_operate_pos());

-- DISPUTES, NOTIFICATIONS, WISHLISTS, AUDIT LOGS, SETTINGS
create policy "upscycle_disputes_select" on public.upscycle_disputes for select
  using (raised_by = auth.uid() or public.upscycle_is_staff());
create policy "upscycle_disputes_insert" on public.upscycle_disputes for insert with check (raised_by = auth.uid());
create policy "upscycle_disputes_admin_update" on public.upscycle_disputes for update using (public.upscycle_is_staff());

create policy "upscycle_notifications_self" on public.upscycle_notifications for select using (user_id = auth.uid());
create policy "upscycle_notifications_self_update" on public.upscycle_notifications for update using (user_id = auth.uid());
create policy "upscycle_notifications_staff_insert" on public.upscycle_notifications for insert with check (public.upscycle_is_staff() or user_id = auth.uid());

create policy "upscycle_wishlists_self" on public.upscycle_wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "upscycle_audit_logs_admin" on public.upscycle_audit_logs for select using (public.upscycle_is_admin());
create policy "upscycle_audit_logs_staff_insert" on public.upscycle_audit_logs for insert with check (auth.uid() is not null);

create policy "upscycle_settings_read" on public.upscycle_platform_settings for select using (true);
create policy "upscycle_settings_admin_all" on public.upscycle_platform_settings for all using (public.upscycle_is_admin());

-- =============================================================================
-- STORAGE BUCKET: upscycle-media
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'upscycle-media',
  'upscycle-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "upscycle_media_public_read"
  on storage.objects for select
  using (bucket_id = 'upscycle-media');

create policy "upscycle_media_auth_upload"
  on storage.objects for insert
  with check (bucket_id = 'upscycle-media' and auth.role() = 'authenticated');

create policy "upscycle_media_owner_delete"
  on storage.objects for delete
  using (bucket_id = 'upscycle-media' and (auth.uid()::text = (storage.foldername(name))[1] or public.upscycle_is_admin()));


-- >>> FILE: 0003_upscycle_rpcs.sql <<<
-- =============================================================================
-- UPSCYCLE â€” MIGRATION 0003: TRANSACTION-SAFE ATOMIC RPCs
-- Ensures double-sale prevention, server-side commission snapshotting,
-- independent verification, deposit intake, and settlement integrity.
-- =============================================================================

-- 1. Resolve effective commission rule & calculate buyer total
create or replace function public.upscycle_calculate_price(
  p_asking_price numeric,
  p_category_id uuid default null,
  p_school_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rule public.upscycle_commission_rules%rowtype;
  v_rate numeric(5,2) := 10.00;
  v_min_fee numeric(12,2) := 0.00;
  v_rule_id uuid := null;
  v_commission numeric(12,2);
  v_buyer_total numeric(12,2);
begin
  if p_asking_price is null or p_asking_price <= 0 then
    raise exception 'Asking price must be greater than zero';
  end if;

  -- Prefer category-specific active rule
  if p_category_id is not null then
    select * into v_rule
    from public.upscycle_commission_rules
    where is_active = true
      and category_id = p_category_id
      and (p_school_id is null or school_id = p_school_id or school_id is null)
      and effective_from <= now()
      and (effective_to is null or effective_to >= now())
    order by school_id nulls last, effective_from desc
    limit 1;
  end if;

  -- Fallback to global default rule
  if not found then
    select * into v_rule
    from public.upscycle_commission_rules
    where is_active = true
      and is_global_default = true
      and (p_school_id is null or school_id = p_school_id or school_id is null)
      and effective_from <= now()
      and (effective_to is null or effective_to >= now())
    order by school_id nulls last, effective_from desc
    limit 1;
  end if;

  if v_rule.id is not null then
    v_rate := v_rule.rate_percent;
    v_min_fee := coalesce(v_rule.minimum_fee, 0);
    v_rule_id := v_rule.id;
  end if;

  v_commission := greatest(round((p_asking_price * v_rate) / 100.0, 2), v_min_fee);
  v_buyer_total := round(p_asking_price + v_commission, 2);

  return jsonb_build_object(
    'asking_price', round(p_asking_price, 2),
    'commission_rate', v_rate,
    'commission_rule_id', v_rule_id,
    'minimum_fee', v_min_fee,
    'commission_amount', v_commission,
    'buyer_total', v_buyer_total,
    'seller_receives', round(p_asking_price, 2)
  );
end;
$$;

-- 2. Atomic Reservation (prevents concurrent double reservations)
create or replace function public.upscycle_reserve_product(
  p_product_id uuid,
  p_buyer_id uuid,
  p_hold_hours integer default 48
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.upscycle_products%rowtype;
  v_inv public.upscycle_inventory_items%rowtype;
  v_price jsonb;
  v_res_id uuid;
  v_res_code text;
  v_expires_at timestamptz := now() + make_interval(hours => greatest(1, least(p_hold_hours, 168)));
begin
  -- Lock product row to prevent race conditions
  select * into v_product
  from public.upscycle_products
  where id = p_product_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'message', 'Product not found.');
  end if;

  if v_product.status <> 'available' then
    return jsonb_build_object('ok', false, 'code', 'unavailable', 'message', 'This product is no longer available for reservation.');
  end if;

  if v_product.seller_id = p_buyer_id then
    return jsonb_build_object('ok', false, 'code', 'self_purchase', 'message', 'You cannot reserve your own listing.');
  end if;

  -- Lock inventory item if present
  select * into v_inv
  from public.upscycle_inventory_items
  where product_id = p_product_id
  for update;

  if found and v_inv.status <> 'available' then
    return jsonb_build_object('ok', false, 'code', 'inventory_unavailable', 'message', 'Physical inventory is currently unavailable.');
  end if;

  v_price := public.upscycle_calculate_price(v_product.asking_price, v_product.category_id, v_product.school_id);
  v_res_code := 'RES-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.upscycle_reservations (
    reservation_code, school_id, product_id, inventory_item_id, buyer_id, seller_id,
    seller_asking_price, commission_rate_snapshot, commission_amount, total_price,
    status, expires_at
  ) values (
    v_res_code, v_product.school_id, v_product.id, v_inv.id, p_buyer_id, v_product.seller_id,
    (v_price->>'asking_price')::numeric,
    (v_price->>'commission_rate')::numeric,
    (v_price->>'commission_amount')::numeric,
    (v_price->>'buyer_total')::numeric,
    'active', v_expires_at
  ) returning id into v_res_id;

  update public.upscycle_products set status = 'reserved' where id = p_product_id;

  if v_inv.id is not null then
    update public.upscycle_inventory_items set status = 'reserved' where id = v_inv.id;
    insert into public.upscycle_inventory_movements (
      inventory_item_id, from_location_id, to_location_id, from_status, to_status, reason, performed_by
    ) values (
      v_inv.id, v_inv.location_id, v_inv.location_id, 'available', 'reserved', 'Reserved in person: ' || v_res_code, p_buyer_id
    );
  end if;

  -- Notify buyer & seller
  insert into public.upscycle_notifications (user_id, category, title, body, link_url)
  values
    (p_buyer_id, 'reservation', 'Reservation confirmed: ' || v_res_code,
     'Visit the thrift room before ' || to_char(v_expires_at, 'DD Mon YYYY HH24:MI') || ' to inspect and pay in person.',
     '/buyer/reservations/' || v_res_id::text),
    (v_product.seller_id, 'reservation', 'Your item has been reserved',
     v_product.title || ' is reserved for in-person inspection (' || v_res_code || ').',
     '/seller/listings');

  return jsonb_build_object(
    'ok', true,
    'reservation_id', v_res_id,
    'reservation_code', v_res_code,
    'expires_at', v_expires_at,
    'pricing', v_price
  );
end;
$$;

-- 3. Atomic Cancel / Expire Reservation
create or replace function public.upscycle_cancel_reservation(
  p_reservation_id uuid,
  p_actor_id uuid,
  p_new_status text default 'cancelled',
  p_reason text default 'Cancelled by user'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.upscycle_reservations%rowtype;
begin
  select * into v_res from public.upscycle_reservations where id = p_reservation_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'Reservation not found.');
  end if;
  if v_res.status <> 'active' then
    return jsonb_build_object('ok', false, 'message', 'Reservation is no longer active.');
  end if;

  update public.upscycle_reservations
  set status = p_new_status, cancelled_at = now(), cancellation_reason = p_reason
  where id = p_reservation_id;

  update public.upscycle_products set status = 'available' where id = v_res.product_id and status = 'reserved';
  if v_res.inventory_item_id is not null then
    update public.upscycle_inventory_items set status = 'available' where id = v_res.inventory_item_id and status = 'reserved';
    insert into public.upscycle_inventory_movements (
      inventory_item_id, from_status, to_status, reason, performed_by
    ) values (
      v_res.inventory_item_id, 'reserved', 'available', p_reason, p_actor_id
    );
  end if;

  return jsonb_build_object('ok', true, 'status', p_new_status);
end;
$$;

-- 4. Atomic Sale Completion (Online or Physical POS â€” prevents double sales!)
create or replace function public.upscycle_complete_sale(
  p_product_id uuid,
  p_buyer_id uuid,
  p_channel text,
  p_payment_method text,
  p_amount_received numeric,
  p_idempotency_key text,
  p_processed_by uuid default null,
  p_reservation_id uuid default null,
  p_provider text default 'sandbox',
  p_provider_payment_id text default null,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_order public.upscycle_orders%rowtype;
  v_product public.upscycle_products%rowtype;
  v_inv public.upscycle_inventory_items%rowtype;
  v_res public.upscycle_reservations%rowtype;
  v_category_name text := '';
  v_price jsonb;
  v_asking numeric(12,2);
  v_rate numeric(5,2);
  v_rule_id uuid;
  v_commission numeric(12,2);
  v_total numeric(12,2);
  v_change numeric(12,2) := 0;
  v_order_id uuid;
  v_order_number text;
  v_payment_id uuid;
begin
  -- Idempotency check
  if p_idempotency_key is not null then
    select * into v_existing_order from public.upscycle_orders where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object(
        'ok', true,
        'idempotent_replay', true,
        'order_id', v_existing_order.id,
        'order_number', v_existing_order.order_number,
        'total_amount', v_existing_order.total_amount
      );
    end if;
  end if;

  -- Lock product row
  select * into v_product from public.upscycle_products where id = p_product_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'message', 'Product not found.');
  end if;

  -- Validate reservation if provided
  if p_reservation_id is not null then
    select * into v_res from public.upscycle_reservations where id = p_reservation_id for update;
    if not found or v_res.status <> 'active' or v_res.product_id <> p_product_id then
      return jsonb_build_object('ok', false, 'code', 'invalid_reservation', 'message', 'Reservation is not active for this item.');
    end if;
    if v_product.status not in ('reserved', 'available') then
      return jsonb_build_object('ok', false, 'code', 'already_sold', 'message', 'Product is already sold or unavailable.');
    end if;
    v_asking := v_res.seller_asking_price;
    v_rate := v_res.commission_rate_snapshot;
    v_commission := v_res.commission_amount;
    v_total := v_res.total_price;
  else
    if v_product.status <> 'available' then
      return jsonb_build_object('ok', false, 'code', 'already_sold', 'message', 'Product is already sold, reserved, or unavailable.');
    end if;
    v_price := public.upscycle_calculate_price(v_product.asking_price, v_product.category_id, v_product.school_id);
    v_asking := (v_price->>'asking_price')::numeric;
    v_rate := (v_price->>'commission_rate')::numeric;
    v_rule_id := nullif(v_price->>'commission_rule_id', '')::uuid;
    v_commission := (v_price->>'commission_amount')::numeric;
    v_total := (v_price->>'buyer_total')::numeric;
  end if;

  if p_amount_received < v_total then
    return jsonb_build_object('ok', false, 'code', 'insufficient_amount', 'message', 'Amount received is less than the total due.');
  end if;
  v_change := round(p_amount_received - v_total, 2);

  select name into v_category_name from public.upscycle_categories where id = v_product.category_id;
  select * into v_inv from public.upscycle_inventory_items where product_id = p_product_id for update;

  v_order_number := 'UPS-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.upscycle_orders (
    order_number, school_id, buyer_id, reservation_id, channel, payment_method,
    subtotal_seller_amount, commission_total, total_amount, amount_received, change_given,
    status, idempotency_key, processed_by, paid_at, notes
  ) values (
    v_order_number, v_product.school_id, p_buyer_id, p_reservation_id, p_channel, p_payment_method,
    v_asking, v_commission, v_total, p_amount_received, v_change,
    case when p_channel = 'in_person_pos' then 'completed' else 'paid' end,
    p_idempotency_key, coalesce(p_processed_by, p_buyer_id), now(), p_notes
  ) returning id into v_order_id;

  insert into public.upscycle_order_items (
    order_id, product_id, inventory_item_id, seller_id,
    product_title_snapshot, category_name_snapshot,
    seller_asking_price, commission_rate_snapshot, commission_rule_id_snapshot,
    commission_amount, buyer_line_total, seller_net_payable
  ) values (
    v_order_id, v_product.id, v_inv.id, v_product.seller_id,
    v_product.title, coalesce(v_category_name, ''),
    v_asking, v_rate, v_rule_id,
    v_commission, v_total, v_asking
  );

  insert into public.upscycle_payments (
    order_id, provider, provider_payment_id, idempotency_key, amount, status
  ) values (
    v_order_id, p_provider, p_provider_payment_id, p_idempotency_key, v_total, 'captured'
  ) returning id into v_payment_id;

  -- Cash ledger entry for physical cash sales
  if p_payment_method = 'cash' then
    insert into public.upscycle_cash_transactions (
      school_id, order_id, transaction_type, amount, reference, notes, recorded_by
    ) values (
      v_product.school_id, v_order_id, 'cash_sale', v_total, v_order_number,
      'Cash sale via POS', coalesce(p_processed_by, p_buyer_id)
    );
  end if;

  -- Mark reservation converted if applicable
  if p_reservation_id is not null then
    update public.upscycle_reservations set status = 'converted' where id = p_reservation_id;
  end if;

  -- Transition product & inventory to sold / awaiting_handover
  update public.upscycle_products
  set status = case when p_channel = 'in_person_pos' then 'sold' else 'awaiting_handover' end
  where id = p_product_id;

  if v_inv.id is not null then
    update public.upscycle_inventory_items
    set status = case when p_channel = 'in_person_pos' then 'sold' else 'awaiting_handover' end
    where id = v_inv.id;

    insert into public.upscycle_inventory_movements (
      inventory_item_id, from_location_id, to_location_id, from_status, to_status, reason, performed_by
    ) values (
      v_inv.id, v_inv.location_id, v_inv.location_id, v_inv.status,
      case when p_channel = 'in_person_pos' then 'sold' else 'awaiting_handover' end,
      'Completed order ' || v_order_number,
      coalesce(p_processed_by, p_buyer_id)
    );
  end if;

  -- Notifications
  insert into public.upscycle_notifications (user_id, category, title, body, link_url)
  values
    (p_buyer_id, 'order', 'Purchase confirmed: ' || v_order_number,
     'Thank you for purchasing ' || v_product.title || ' (â‚¹' || v_total::text || ').',
     '/buyer/purchases/' || v_order_id::text),
    (v_product.seller_id, 'order', 'Your item has sold!',
     v_product.title || ' sold for â‚¹' || v_asking::text || ' net payable (Order ' || v_order_number || ').',
     '/seller/earnings');

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'payment_id', v_payment_id,
    'seller_asking_price', v_asking,
    'commission_rate', v_rate,
    'commission_amount', v_commission,
    'total_amount', v_total,
    'change_given', v_change
  );
end;
$$;

-- 5. Expire overdue reservations automatically
create or replace function public.upscycle_expire_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rec record;
  v_count integer := 0;
begin
  for v_rec in
    select id, product_id, inventory_item_id
    from public.upscycle_reservations
    where status = 'active' and expires_at < now()
    for update skip locked
  loop
    update public.upscycle_reservations
    set status = 'expired', cancelled_at = now(), cancellation_reason = 'Reservation expired automatically'
    where id = v_rec.id;

    update public.upscycle_products set status = 'available' where id = v_rec.product_id and status = 'reserved';
    if v_rec.inventory_item_id is not null then
      update public.upscycle_inventory_items set status = 'available' where id = v_rec.inventory_item_id and status = 'reserved';
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;


-- >>> FILE: 0004_upscycle_seed.sql <<<
-- =============================================================================
-- UPSCYCLE â€” MIGRATION 0004: SEED DATA (DEMO / FICTIONAL â€” EASILY REMOVABLE)
-- Delete demo rows anytime with:
--   DELETE FROM public.upscycle_products WHERE is_demo = true;
--   DELETE FROM public.upscycle_orders WHERE is_demo = true;
-- =============================================================================

-- Default School
insert into public.upscycle_schools (id, name, slug, email_domain, address, thrift_room_location, thrift_room_hours)
values (
  '00000000-0000-0000-0000-000000000001',
  'UPSCYCLE Campus Thrift Room',
  'upscycle-campus',
  null,
  'Main Campus Block A, Ground Floor',
  'Room A-104 (Next to Student Commons)',
  'Monâ€“Fri, 12:30 PM â€“ 4:30 PM'
) on conflict (slug) do nothing;

-- Roles
insert into public.upscycle_roles (slug, name, description, is_staff) values
  ('super_admin', 'Super Administrator', 'Full platform and security administration', true),
  ('school_admin', 'School Administrator', 'Manages school marketplace, users, commissions and settlements', true),
  ('inventory_operator', 'Inventory Operator', 'Receives deposits, assigns storage locations and prints QR labels', true),
  ('verification_operator', 'Verification Operator', 'Inspects physical items and approves or adjusts ratings', true),
  ('pos_operator', 'Physical Sales Operator', 'Operates thrift room POS and records cash/digital sales', true),
  ('seller', 'Student Seller', 'Lists items for sale and tracks earnings', false),
  ('buyer', 'Student Buyer', 'Browses, reserves and purchases items', false),
  ('guardian', 'Guardian', 'Provides consent and settlement oversight for minors', false)
on conflict (slug) do nothing;

-- Dynamic Categories (broad recommerce â€” NOT restricted to school supplies!)
insert into public.upscycle_categories (id, school_id, name, slug, description, icon_name, sort_order, default_commission_rate) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Electronics & Audio', 'electronics', 'Headphones, keyboards, tablets, accessories, gadgets and more', 'Cpu', 1, 10.00),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Books & Literature', 'books', 'Fiction, non-fiction, biographies, graphic novels and references', 'BookOpen', 2, 8.00),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Fashion & Footwear', 'fashion', 'Jackets, denim, sneakers, bags, watches and everyday apparel', 'Shirt', 3, 9.00),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Home & Furniture', 'home-furniture', 'Desk lamps, chairs, organizers, decor and small appliances', 'Armchair', 4, 7.00),
  ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Sports & Outdoors', 'sports', 'Racquets, cycles, skateboards, fitness gear and backpacks', 'Dumbbell', 5, 9.00),
  ('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'Music & Instruments', 'music', 'Guitars, ukuleles, MIDI controllers, stands and accessories', 'Music', 6, 9.00),
  ('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Art & Hobbies', 'art-hobbies', 'Sketch kits, easels, craft tools, calligraphy and DIY gear', 'Palette', 7, 8.00),
  ('10000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'Photography & Video', 'photography', 'Cameras, tripods, lenses, ring lights and editing gear', 'Camera', 8, 10.00),
  ('10000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'Board Games & Collectibles', 'collectibles', 'Strategy games, vinyl records, figurines and vintage finds', 'Sparkles', 9, 10.00),
  ('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'Kitchen & Everyday', 'kitchen-everyday', 'Bottles, flasks, kettles, organizers and utility items', 'Coffee', 10, 8.00)
on conflict (slug) do nothing;

-- Dynamic Category Attributes
insert into public.upscycle_category_attributes (category_id, name, slug, field_type, options, is_required, is_filterable, sort_order) values
  ('10000000-0000-0000-0000-000000000001', 'Power / Connectivity', 'connectivity', 'select', '["USB-C","Lightning","Bluetooth","Wired 3.5mm","AC Power","Battery"]', false, true, 1),
  ('10000000-0000-0000-0000-000000000001', 'Warranty Remaining', 'warranty', 'text', '[]', false, false, 2),
  ('10000000-0000-0000-0000-000000000001', 'Original Box Included', 'original_box', 'boolean', '[]', false, true, 3),
  ('10000000-0000-0000-0000-000000000002', 'Author / Publisher', 'author', 'text', '[]', false, false, 1),
  ('10000000-0000-0000-0000-000000000002', 'Edition / Year', 'edition_year', 'text', '[]', false, false, 2),
  ('10000000-0000-0000-0000-000000000002', 'Cover Type', 'cover_type', 'select', '["Hardcover","Paperback","Spiral","Box Set"]', false, true, 3),
  ('10000000-0000-0000-0000-000000000003', 'Size', 'size', 'select', '["XS","S","M","L","XL","XXL","UK 6","UK 7","UK 8","UK 9","UK 10","One Size"]', true, true, 1),
  ('10000000-0000-0000-0000-000000000003', 'Colour', 'colour', 'text', '[]', true, true, 2),
  ('10000000-0000-0000-0000-000000000003', 'Material', 'material', 'text', '[]', false, false, 3),
  ('10000000-0000-0000-0000-000000000004', 'Dimensions (cm)', 'dimensions', 'measurement', '[]', false, false, 1),
  ('10000000-0000-0000-0000-000000000004', 'Primary Material', 'primary_material', 'text', '[]', false, false, 2)
on conflict (category_id, slug) do nothing;

-- Global & Category Commission Rules
insert into public.upscycle_commission_rules (id, school_id, category_id, name, rate_percent, minimum_fee, is_global_default, is_active) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', null, 'Global Default Commission', 10.00, 0.00, true, true),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Books Rate', 8.00, 0.00, false, true),
  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Fashion Rate', 9.00, 0.00, false, true),
  ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'Home & Furniture Rate', 7.00, 0.00, false, true)
on conflict (id) do nothing;

-- Storage Locations (Thrift Room)
insert into public.upscycle_inventory_locations (school_id, code, room, shelf, cabinet, section, description, capacity) values
  ('00000000-0000-0000-0000-000000000001', 'A-01-A', 'Room A', 'Shelf 01', 'Cabinet 1', 'Section A', 'Electronics & Audio bay', 40),
  ('00000000-0000-0000-0000-000000000001', 'A-02-B', 'Room A', 'Shelf 02', 'Cabinet 1', 'Section B', 'Books & Media rack', 80),
  ('00000000-0000-0000-0000-000000000001', 'B-01-A', 'Room B', 'Shelf 01', 'Garment Rack', 'Section A', 'Apparel & Footwear', 60),
  ('00000000-0000-0000-0000-000000000001', 'B-02-C', 'Room B', 'Shelf 02', 'Open Bay', 'Section C', 'Sports, Music & Large Items', 25),
  ('00000000-0000-0000-0000-000000000001', 'INTAKE-01', 'Room A', 'Counter', 'Intake Desk', 'Tray 1', 'Pending verification intake tray', 30)
on conflict (code) do nothing;

-- Prohibited Products & Keywords
insert into public.upscycle_prohibited_products (school_id, name, category_label, reason, severity) values
  ('00000000-0000-0000-0000-000000000001', 'Alcohol, Nicotine & Vapes', 'Age-Restricted', 'Strictly prohibited on campus and by law', 'block'),
  ('00000000-0000-0000-0000-000000000001', 'Weapons, Blades & Explosives', 'Safety Hazard', 'Zero-tolerance safety policy', 'block'),
  ('00000000-0000-0000-0000-000000000001', 'Controlled Substances & Prescription Drugs', 'Illegal / Regulated', 'Prohibited regulated substances', 'block'),
  ('00000000-0000-0000-0000-000000000001', 'Counterfeit or Stolen Goods', 'Legal Compliance', 'Must own the item legitimately', 'block'),
  ('00000000-0000-0000-0000-000000000001', 'Paid Courses, Financial & Gambling Products', 'Policy Restricted', 'Only approved physical products may be listed', 'block'),
  ('00000000-0000-0000-0000-000000000001', 'Hazardous Chemicals & Batteries (Damaged)', 'Safety Hazard', 'Fire and chemical risk in thrift room', 'flag_for_review')
on conflict do nothing;

insert into public.upscycle_prohibited_keywords (school_id, keyword, action, reason) values
  ('00000000-0000-0000-0000-000000000001', 'vape', 'block', 'Nicotine product'),
  ('00000000-0000-0000-0000-000000000001', 'cigarette', 'block', 'Tobacco product'),
  ('00000000-0000-0000-0000-000000000001', 'alcohol', 'block', 'Alcohol is prohibited'),
  ('00000000-0000-0000-0000-000000000001', 'knife', 'flag', 'Weapon/blade check required'),
  ('00000000-0000-0000-0000-000000000001', 'replica', 'flag', 'Counterfeit compliance check required'),
  ('00000000-0000-0000-0000-000000000001', 'course pdf', 'block', 'Digital courses are not allowed')
on conflict (keyword) do nothing;

-- Platform Settings
insert into public.upscycle_platform_settings (setting_key, setting_value, description) values
  ('marketplace_policy', '{"private_community_only": true, "reservation_hold_hours": 48, "max_images_per_listing": 8, "min_images_per_listing": 1, "require_guardian_for_minors": true}'::jsonb, 'Core marketplace rules and reservation expiry'),
  ('payment_config', '{"mode": "sandbox", "live_enabled": false, "currency": "INR", "currency_symbol": "â‚¹", "cash_pos_enabled": true}'::jsonb, 'Payment provider configuration (sandbox by default)'),
  ('thrift_room_info', '{"location": "Main Campus, Room A-104", "hours": "Monâ€“Fri, 12:30 PM â€“ 4:30 PM", "pickup_note": "Bring your Order ID or Reservation Code for handover."}'::jsonb, 'Physical thrift room pickup details'),
  ('refund_policy', '{"window_hours": 48, "eligible_reasons": ["product_mismatch", "undisclosed_defects", "damaged_item", "payment_issue"]}'::jsonb, 'Dispute and refund window rules')
on conflict (setting_key) do nothing;


