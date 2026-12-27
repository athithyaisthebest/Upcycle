"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SELLER_NAV } from "@/app/seller/page";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Product } from "@/types/database";

export default function SellerListingsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    supabase
      .from("upscycle_products")
      .select("*")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setProducts((data || []) as Product[]));
  }, [user]);

  return (
    <DashboardShell title="Seller Studio" subtitle="My Listings" items={SELLER_NAV}>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[#102A43]">My Listings</h1>
        <Link href="/seller/listings/new" className="rounded-lg bg-[#2864A8] px-4 py-2 text-sm font-medium text-white">
          + New Listing
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="No listings yet"
          description="List your first physical item with photos, condition rating, and transparent pricing."
          actionLabel="Create Listing"
          actionHref="/seller/listings/new"
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9FC] text-xs uppercase text-[#728096]">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Asking</th>
                <th className="px-4 py-3">Ratings (S / V)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F9FC]">
                  <td className="px-4 py-3 font-medium text-[#102A43]">{p.title}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#728096]">{p.listing_code}</td>
                  <td className="px-4 py-3 tabular-nums font-medium">{formatCurrency(p.asking_price)}</td>
                  <td className="px-4 py-3 text-xs">
                    Seller {p.seller_quality_rating}/5 · Verifier {p.verifier_quality_rating ? `${p.verifier_quality_rating}/5` : "—"}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-xs text-[#728096]">{formatDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
