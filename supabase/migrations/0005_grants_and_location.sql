-- =============================================================================
-- UPSCYCLE — GRANT PERMISSIONS & UPDATE THRIFT ROOM LOCATION
-- Run this once in Supabase Dashboard → SQL Editor for project ddxuxndirhdtpeoyudfj.
-- RLS policies still strictly enforce per-user and per-role access!
-- =============================================================================

grant usage on schema public to anon, authenticated;

do $$
declare
  r record;
begin
  for r in
    select tablename
    from pg_tables
    where schemaname = 'public'
      and tablename like 'upscycle_%'
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', r.tablename);
  end loop;
end;
$$;

-- Public read grants (RLS filters rows to only public catalog data)
grant select on public.upscycle_schools to anon;
grant select on public.upscycle_categories to anon;
grant select on public.upscycle_subcategories to anon;
grant select on public.upscycle_category_attributes to anon;
grant select on public.upscycle_products to anon;
grant select on public.upscycle_product_images to anon;
grant select on public.upscycle_product_attributes to anon;
grant select on public.upscycle_product_condition_assessments to anon;
grant select on public.upscycle_commission_rules to anon;
grant select on public.upscycle_prohibited_products to anon;
grant select on public.upscycle_platform_settings to anon;
grant select on public.upscycle_roles to anon;

-- Allow RPC execution
grant execute on function public.upscycle_calculate_price(numeric, uuid, uuid) to anon, authenticated;
grant execute on function public.upscycle_reserve_product(uuid, uuid, integer) to authenticated;
grant execute on function public.upscycle_cancel_reservation(uuid, uuid, text, text) to authenticated;
grant execute on function public.upscycle_complete_sale(uuid, uuid, text, text, numeric, text, uuid, uuid, text, text, text) to authenticated;

-- Update thrift room location to AS 1, IGCSE High School Block, Third Floor
update public.upscycle_schools
set address = 'IGCSE High School Block, Third Floor',
    thrift_room_location = 'AS 1, IGCSE High School Block, Third Floor'
where slug = 'upscycle-campus';

update public.upscycle_platform_settings
set setting_value = jsonb_set(setting_value, '{location}', '"AS 1, IGCSE High School Block, Third Floor"')
where setting_key = 'thrift_room_info';

update public.upscycle_reservations
set viewing_instructions = 'Visit the thrift room at AS 1, IGCSE High School Block, Third Floor with your Reservation ID during open hours.'
where status = 'active';
