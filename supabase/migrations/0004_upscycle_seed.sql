-- =============================================================================
-- UPSCYCLE — MIGRATION 0004: SEED DATA (DEMO / FICTIONAL — EASILY REMOVABLE)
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
  'IGCSE High School Block, Third Floor',
  'AS 1, IGCSE High School Block, Third Floor',
  'Mon–Fri, 12:30 PM – 4:30 PM'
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

-- Dynamic Categories (broad recommerce — NOT restricted to school supplies!)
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
  ('payment_config', '{"mode": "sandbox", "live_enabled": false, "currency": "INR", "currency_symbol": "₹", "cash_pos_enabled": true}'::jsonb, 'Payment provider configuration (sandbox by default)'),
  ('thrift_room_info', '{"location": "AS 1, IGCSE High School Block, Third Floor", "hours": "Mon–Fri, 12:30 PM – 4:30 PM", "pickup_note": "Bring your Order ID or Reservation Code for handover."}'::jsonb, 'Physical thrift room pickup details'),
  ('refund_policy', '{"window_hours": 48, "eligible_reasons": ["product_mismatch", "undisclosed_defects", "damaged_item", "payment_issue"]}'::jsonb, 'Dispute and refund window rules')
on conflict (setting_key) do nothing;
