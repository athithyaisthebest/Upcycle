import React from "react";
import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getActiveCategories } from "@/lib/database/queries";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const { categories } = await getActiveCategories();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
            Dynamic Taxonomy
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#102A43] sm:text-4xl">
            All Categories
          </h1>
          <p className="mt-2 text-sm text-[#728096]">
            UPCYCLE supports any permitted physical product â€” electronics, fashion, books,
            furniture, music, sports, art, collectibles and more. Administrators can add new
            categories dynamically without changing code.
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 transition-all hover:border-[#6E91B8] hover:shadow-xs"
              >
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#F1F6FB] text-[#2864A8]">
                    <Package className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-[#102A43]">{cat.name}</h2>
                  <p className="mt-1.5 text-sm text-[#728096]">{cat.description}</p>
                </div>
                <div className="mt-5 flex items-center justify-between text-xs font-medium text-[#2864A8]">
                  <span>
                    {cat.default_commission_rate != null
                      ? `${cat.default_commission_rate}% category fee`
                      : "Standard platform fee"}
                  </span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Browse <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#728096]">
            New product categories will appear here shortly. Check back soon or explore our
            marketplace.
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
