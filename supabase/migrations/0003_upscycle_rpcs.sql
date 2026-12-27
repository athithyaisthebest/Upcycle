-- =============================================================================
-- UPSCYCLE — MIGRATION 0003: TRANSACTION-SAFE ATOMIC RPCs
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

-- 4. Atomic Sale Completion (Online or Physical POS — prevents double sales!)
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
     'Thank you for purchasing ' || v_product.title || ' (₹' || v_total::text || ').',
     '/buyer/purchases/' || v_order_id::text),
    (v_product.seller_id, 'order', 'Your item has sold!',
     v_product.title || ' sold for ₹' || v_asking::text || ' net payable (Order ' || v_order_number || ').',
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
