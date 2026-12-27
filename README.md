# UPSCYCLE

**Good Things Deserve Another Life.**  
*Discover. Reuse. Resell.*

UPSCYCLE is a full-stack, private community recommerce marketplace supported by a physical thrift room. Built with Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, RLS), Recharts, Zod, and a modular sandbox-first payment architecture.

## Existing Supabase Integration

This project **reuses your existing Supabase project** from `last-saturday`:

- **Project Ref:** `ddxuxndirhdtpeoyudfj`
- **Project URL:** `https://ddxuxndirhdtpeoyudfj.supabase.co`
- **Safety:** All UPSCYCLE tables are prefixed with `upscycle_` (`upscycle_schools`, `upscycle_profiles`, `upscycle_products`, `upscycle_inventory_items`, `upscycle_orders`, etc.) so **no existing tables (`profiles`, `lots`, `bids`) are dropped, altered, or overwritten**.

### Missing Server-Side Credentials Required for Full Live Activation

- `SUPABASE_SERVICE_ROLE_KEY` — required server-side for webhook persistence and privileged admin operations.
- `PAYMENT_PROVIDER_KEY`, `PAYMENT_PROVIDER_SECRET`, `PAYMENT_WEBHOOK_SECRET` — required only when moving out of `sandbox` payment mode.
- `EMAIL_PROVIDER_API_KEY` — optional transactional email provider.

## Key Capabilities

1. **Universal Product Listing Wizard** — 9-step flow with dynamic category attributes, mandatory descriptions, Supabase Storage photo uploads, defect disclosure, honest 1–5 seller self-rating, live commission calculator, and ownership/deposit declarations.
2. **Physical Deposit & Verification** — Independent verifier assessment stored and displayed **separately** from the seller's self-assessment (`Seller Assessed` vs `Physically Verified by UPSCYCLE`).
3. **Thrift-Room Inventory & QR Codes** — Auto-generated `INV-*` codes with scannable SVG QR tags, storage locations, and movement logs.
4. **Dual Purchase Flows** — **Buy Online** (sandbox checkout with HMAC-SHA256 webhook verification and idempotency) and **Request to Pay in Person** (48-hour exclusive atomic reservation).
5. **Physical POS Terminal** — Cash, UPI POS, and Card POS with automatic change calculation and daily cash reconciliation ledger.
6. **Configurable Commission Engine** — Global default + category overrides with **immutable transaction snapshots**.
7. **Concurrency & Security** — PostgreSQL `FOR UPDATE` row locks prevent double sales and double reservations. Strict RLS protects all private member, order, settlement, and cash records.

## Running Locally

```bash
npm install
npm run dev
```

Check live Supabase status anytime at: `http://localhost:3000/api/health`.

## Testing & Verification

```bash
npm test
npm run build
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) and [ADMIN_GUIDE.md](./ADMIN_GUIDE.md) for migration and operating instructions.
