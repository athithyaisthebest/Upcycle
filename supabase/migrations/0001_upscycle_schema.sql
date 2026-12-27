-- =============================================================================
-- UPSCYCLE — MIGRATION 0001: CORE RELATIONAL SCHEMA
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
  currency_symbol text not null default '₹',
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
