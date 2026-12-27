-- =============================================================================
-- UPCYCLE — MIGRATION 0006: DEMO SAMPLE PRODUCTS (EASILY REMOVABLE)
-- Run in Supabase Dashboard → SQL Editor (after 0005_grants_and_location.sql).
-- Uses the first existing user in `auth.users` as the demo seller so zero
-- fake passwords or orphan foreign keys are created.
--
-- To remove all demo items anytime:
--   DELETE FROM public.upscycle_products WHERE is_demo = true;
-- =============================================================================

do $$
declare
  v_seller_id uuid;
  v_school_id uuid := '00000000-0000-0000-0000-000000000001';
  v_p1 uuid; v_p2 uuid; v_p3 uuid; v_p4 uuid;
  v_p5 uuid; v_p6 uuid; v_p7 uuid; v_p8 uuid;
begin
  select id into v_seller_id from auth.users order by created_at asc limit 1;
  if v_seller_id is null then
    raise notice 'No user found in auth.users yet. Register one account at /register first, then re-run this script.';
    return;
  end if;

  -- Ensure seller profile exists in upscycle_profiles
  insert into public.upscycle_profiles (id, school_id, email, full_name, account_status, community_verified)
  select u.id, v_school_id, coalesce(u.email, 'demo@upcycle.local'),
         coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, 'Member'), '@', 1)),
         'active', true
  from auth.users u where u.id = v_seller_id
  on conflict (id) do nothing;

  -- 1. Electronics — Physically Verified (Agree 5/5)
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure, accessories_included,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000001',
    'LST-DEMO-01', 'Sony WH-1000XM4 Wireless Headphones', 'demo-sony-wh-1000xm4', 'Sony', 'WH-1000XM4',
    'Lightly used noise-cancelling headphones with original carry case, USB-C cable, and flight adapter. Battery holds full charge.',
    'like_new', 5, 5, 'agree', '[]'::jsonb, 'Hard case, USB-C cable, aux cord',
    12000.00, 13200.00, 10.00, true, true, 'approved', 'available',
    true, false, true, now()
  ) on conflict (slug) do nothing returning id into v_p1;

  if v_p1 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p1, 'demo/headphones.jpg', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 'Sony Wireless Headphones', 0, true);
  end if;

  -- 2. Books — Physically Verified (Adjusted 4 -> 3)
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure, defect_notes,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000002',
    'LST-DEMO-02', 'Atomic Habits — Hardcover Edition', 'demo-atomic-habits-hardcover', 'Penguin', '2021 Hardcover',
    'Clean hardcover copy read once. A couple of lightly pencilled margins on chapter 2, spine completely intact.',
    'good', 4, 3, 'adjusted', '["Minor scratches", "Visible wear"]'::jsonb, 'Light pencil notes on 3 pages noted during inspection.',
    400.00, 432.00, 8.00, true, true, 'approved_with_corrections', 'available',
    true, false, true, now()
  ) on conflict (slug) do nothing returning id into v_p2;

  if v_p2 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p2, 'demo/books.jpg', 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', 'Hardcover Book', 0, true);
  end if;

  -- 3. Fashion — Physically Verified (Agree 4/5)
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000003',
    'LST-DEMO-03', 'Vintage Indigo Denim Jacket (Size M)', 'demo-vintage-denim-jacket', 'Levi''s', 'Trucker',
    'Classic washed indigo denim jacket, gently worn for one winter. All buttons secure, zero tears.',
    'good', 4, 4, 'agree', '[]'::jsonb,
    1500.00, 1635.00, 9.00, true, true, 'approved', 'available',
    true, true, true, now()
  ) on conflict (slug) do nothing returning id into v_p3;

  if v_p3 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p3, 'demo/jacket.jpg', 'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?auto=format&fit=crop&w=900&q=80', 'Denim Jacket', 0, true);
  end if;

  -- 4. Home & Furniture — Physically Verified (Agree 5/5)
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000004',
    'LST-DEMO-04', 'Minimalist Matte Desk Lamp', 'demo-minimalist-desk-lamp', 'IKEA', 'FORSÅ',
    'Warm-white LED compatible metal desk lamp with adjustable arm. Great for late-night study desks.',
    'like_new', 5, 5, 'agree', '[]'::jsonb,
    900.00, 963.00, 7.00, true, true, 'approved', 'available',
    true, false, true, now()
  ) on conflict (slug) do nothing returning id into v_p4;

  if v_p4 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p4, 'demo/lamp.jpg', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80', 'Minimalist Desk Lamp', 0, true);
  end if;

  -- 5. Music — Physically Verified (Disagree 5 -> 3 example!)
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure, defect_notes, accessories_included,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000006',
    'LST-DEMO-05', 'Acoustic Concert Ukulele + Gig Bag', 'demo-concert-ukulele', 'Kala', 'KA-C',
    'Warm tone mahogany ukulele with padded gig bag. Plays well and stays in tune.',
    'good', 5, 3, 'disagree', '["Minor scratches"]'::jsonb, 'Small cosmetic scuff on lower bout noted by verifier; strings show light play wear.', 'Padded gig bag, tuner',
    2200.00, 2398.00, 9.00, true, true, 'approved_with_corrections', 'available',
    false, true, true, now()
  ) on conflict (slug) do nothing returning id into v_p5;

  if v_p5 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p5, 'demo/ukulele.jpg', 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=900&q=80', 'Concert Ukulele', 0, true);
  end if;

  -- 6. Photography — Reserved (In-Person Hold)
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000008',
    'LST-DEMO-06', 'Compact Film Camera (35mm)', 'demo-35mm-film-camera', 'Kodak', 'M35',
    'Reusable 35mm film camera with built-in flash. Tested shutter and rewind mechanism.',
    'like_new', 4, 4, 'agree', '[]'::jsonb,
    1800.00, 1980.00, 10.00, true, true, 'approved', 'reserved',
    false, true, true, now()
  ) on conflict (slug) do nothing returning id into v_p6;

  if v_p6 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p6, 'demo/camera.jpg', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80', '35mm Film Camera', 0, true);
  end if;

  -- 7. Sports — Available
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating, verifier_quality_rating,
    verifier_rating_agreement, defects_disclosure,
    asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo, published_at
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000005',
    'LST-DEMO-07', 'Yonex Astrox Badminton Racquet', 'demo-yonex-racquet', 'Yonex', 'Astrox Lite',
    'Lightweight graphite badminton racquet with freshly re-wrapped grip and cover.',
    'good', 4, 4, 'agree', '[]'::jsonb,
    1600.00, 1744.00, 9.00, true, true, 'approved', 'available',
    false, false, true, now()
  ) on conflict (slug) do nothing returning id into v_p7;

  if v_p7 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p7, 'demo/racquet.jpg', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80', 'Badminton Racquet', 0, true);
  end if;

  -- 8. Collectibles / Board Games — Pending Verification
  insert into public.upscycle_products (
    school_id, seller_id, category_id, listing_code, title, slug, brand, model,
    description, condition_declared, seller_quality_rating,
    defects_disclosure, asking_price, display_price, commission_rate_preview,
    ownership_declared, deposit_confirmed, verification_status, status,
    is_featured, is_unique_find, is_demo
  ) values (
    v_school_id, v_seller_id, '10000000-0000-0000-0000-000000000009',
    'LST-DEMO-08', 'Catan Strategy Board Game (Complete)', 'demo-catan-board-game', 'Kosmos', '5th Edition',
    'All hex tiles, resource cards, settlements, and dice present. Outer box corner slightly scuffed.',
    'good', 4, '["Packaging worn/missing"]'::jsonb,
    1400.00, 1540.00, 10.00, true, true, 'pending_deposit', 'awaiting_verification',
    false, false, true
  ) on conflict (slug) do nothing returning id into v_p8;

  if v_p8 is not null then
    insert into public.upscycle_product_images (product_id, storage_path, public_url, alt_text, sort_order, is_primary)
    values (v_p8, 'demo/boardgame.jpg', 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=900&q=80', 'Strategy Board Game', 0, true);
  end if;
end;
$$;
