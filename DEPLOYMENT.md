# UPSCYCLE Deployment Guide

## 1. Apply Database Migrations to Existing Supabase Project (`ddxuxndirhdtpeoyudfj`)

Because direct Supabase CLI admin access to `ddxuxndirhdtpeoyudfj` is not linked on this machine, apply the 4 idempotent SQL files in order inside the **Supabase Dashboard → SQL Editor**:

1. `supabase/migrations/0001_upscycle_schema.sql` — Creates all `upscycle_*` tables (non-destructive; preserves `lots`, `bids`, `profiles`).
2. `supabase/migrations/0002_upscycle_rls_and_storage.sql` — Enables Row Level Security policies and creates the `upscycle-media` Storage bucket.
3. `supabase/migrations/0003_upscycle_rpcs.sql` — Installs atomic transaction-safe RPCs (`upscycle_calculate_price`, `upscycle_reserve_product`, `upscycle_cancel_reservation`, `upscycle_complete_sale`, `upscycle_expire_reservations`).
4. `supabase/migrations/0004_upscycle_seed.sql` — Seeds default school, 8 RBAC roles, 10 dynamic categories, attributes, storage locations, commission rules, prohibited keywords, and platform settings.

## 2. Verify Connection

Start the app and open `/api/health`. You should see:
- `supabaseConnected: true`
- `migrationsApplied: true`

## 3. Configure Environment Variables (Vercel / Hosting)

Copy `.env.example` values into your hosting provider:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only — never expose to browser)*
- `NEXT_PUBLIC_APP_URL`
- `PAYMENT_PROVIDER_MODE=sandbox` *(keep `sandbox` until provider onboarding and marketplace settlement approval are complete)*
- `NEXT_PUBLIC_PAYMENT_LIVE_ENABLED=false`

## 4. Bootstrap First Super Admin

1. Register an account via `/register`.
2. In the Supabase SQL Editor, grant `super_admin`:

```sql
insert into public.upscycle_user_roles (user_id, role_id)
select u.id, r.id
from auth.users u, public.upscycle_roles r
where u.email = 'your-admin-email@school.edu'
  and r.slug = 'super_admin'
on conflict do nothing;
```

## 5. Remove Demo Data (Optional)

```sql
delete from public.upscycle_products where is_demo = true;
delete from public.upscycle_orders where is_demo = true;
```
