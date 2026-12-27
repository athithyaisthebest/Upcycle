-- =============================================================================
-- UPSCYCLE — MIGRATION 0002: ROW LEVEL SECURITY & STORAGE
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
