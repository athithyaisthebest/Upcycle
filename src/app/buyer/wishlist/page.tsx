"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { BUYER_NAV } from "@/app/buyer/page";
import { useCart } from "@/components/providers/CartProvider";
import { createClient } from "@/lib/supabase/client";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Product } from "@/types/database";

export default function WishlistPage() {
  const { wishlistIds } = useCart();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (wishlistIds.length === 0) {
      setProducts([]);
      return;
    }
    const supabase = createClient();
    supabase
      .from("upscycle_products")
      .select("*, category:upscycle_categories(id,name,slug), images:upscycle_product_images(id,public_url,is_primary)")
      .in("id", wishlistIds)
      .then(({ data }) => setProducts((data || []) as Product[]));
  }, [wishlistIds]);

  return (
    <DashboardShell title="Buyer Portal" subtitle="Wishlist" items={BUYER_NAV}>
      <h1 className="mb-6 text-2xl font-semibold text-[#102A43]">Saved Wishlist</h1>
      {products.length === 0 ? (
        <EmptyState
          title="No saved items yet"
          description="Tap the heart icon on any product to save it for later."
          actionLabel="Browse Marketplace"
          actionHref="/marketplace"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
