import React from "react";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { getActiveCategories, getMarketplaceProducts } from "@/lib/database/queries";
import { CONDITION_LABELS } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    condition?: string;
    rating?: string;
    verified?: string;
    sort?: "newest" | "oldest" | "price_asc" | "price_desc";
  }>;
}) {
  const sp = await searchParams;
  const [{ categories }, { products }] = await Promise.all([
    getActiveCategories(),
    getMarketplaceProducts({
      search: sp.q,
      categorySlug: sp.category,
      condition: sp.condition,
      minRating: sp.rating ? Number(sp.rating) : undefined,
      verifiedOnly: sp.verified === "1",
      sort: sp.sort || "newest",
      limit: 60,
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
              Marketplace
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-[#102A43]">
              Discover Pre-Loved Finds
            </h1>
            <p className="mt-1 text-sm text-[#728096]">
              {products.length} {products.length === 1 ? "item" : "items"} available
            </p>
          </div>

          <form method="GET" action="/marketplace" className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#728096]" />
              <input
                type="search"
                name="q"
                defaultValue={sp.q || ""}
                placeholder="Search title, brand, model…"
                className="h-10 w-60 rounded-lg border border-[#E2E8F0] bg-white pr-3 pl-9 text-sm focus:border-[#2864A8] focus:outline-none"
              />
            </div>
            <select
              name="sort"
              defaultValue={sp.sort || "newest"}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#102A43] focus:border-[#2864A8] focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#102A43] px-4 text-sm font-medium text-white hover:bg-[#163A5F] cursor-pointer"
            >
              Apply
            </button>
          </form>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Filters sidebar */}
          <aside className="lg:col-span-3">
            <form
              method="GET"
              action="/marketplace"
              className="sticky top-24 space-y-6 rounded-xl border border-[#E2E8F0] bg-white p-5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
                <SlidersHorizontal className="h-4 w-4 text-[#2864A8]" />
                Filters
              </div>

              {sp.q && <input type="hidden" name="q" value={sp.q} />}

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#728096]">
                  Category
                </label>
                <select
                  name="category"
                  defaultValue={sp.category || ""}
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 text-sm text-[#102A43]"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#728096]">
                  Condition
                </label>
                <select
                  name="condition"
                  defaultValue={sp.condition || ""}
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 text-sm text-[#102A43]"
                >
                  <option value="">Any condition</option>
                  {Object.entries(CONDITION_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#728096]">
                  Minimum Seller Rating
                </label>
                <select
                  name="rating"
                  defaultValue={sp.rating || ""}
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 text-sm text-[#102A43]"
                >
                  <option value="">Any rating</option>
                  <option value="5">5 / 5 — Excellent</option>
                  <option value="4">4 / 5 & up</option>
                  <option value="3">3 / 5 & up</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#263746]">
                <input
                  type="checkbox"
                  name="verified"
                  value="1"
                  defaultChecked={sp.verified === "1"}
                  className="h-4 w-4 rounded border-[#E2E8F0] accent-[#2864A8]"
                />
                Physically verified only
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#2864A8] py-2 text-sm font-medium text-white hover:bg-[#163A5F] cursor-pointer"
                >
                  Filter
                </button>
                <Link
                  href="/marketplace"
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#728096] hover:bg-[#F1F6FB]"
                >
                  Reset
                </Link>
              </div>
            </form>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {products.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No matching items yet"
                description="Try adjusting your filters, or be the first to list an item in this category."
                actionLabel="Sell an Item"
                actionHref="/seller/listings/new"
              />
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
