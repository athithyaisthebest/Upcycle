"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { BUYER_NAV } from "@/app/buyer/page";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency } from "@/lib/utils";

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, removeFromCart, clearCart } = useCart();
  const [checkingOut, setCheckingOut] = useState(false);

  const total = cart.reduce((sum, i) => sum + i.buyerPrice, 0);

  const handleCheckout = async () => {
    if (!user) {
      toast.info("Please sign in to checkout.");
      router.push("/login?next=/buyer/cart");
      return;
    }
    setCheckingOut(true);
    try {
      let lastOrder = "";
      for (const item of cart) {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product_id: item.productId,
            idempotency_key: `cart_${item.productId}_${Date.now()}`,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(`${item.title}: ${data.error || data.message || "Checkout failed"}`);
          setCheckingOut(false);
          return;
        }
        lastOrder = data.order_number || lastOrder;
      }
      clearCart();
      toast.success("Sandbox checkout completed!");
      router.push(`/buyer/payment-result?status=success&order=${encodeURIComponent(lastOrder)}`);
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <DashboardShell title="Buyer Portal" subtitle="Shopping Cart" items={BUYER_NAV}>
      <h1 className="mb-6 text-2xl font-semibold text-[#102A43]">Shopping Cart</h1>

      {cart.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Explore verified pre-loved items and add them to your cart."
          actionLabel="Explore Marketplace"
          actionHref="/marketplace"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F1F6FB]">
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${item.slug}`} className="truncate text-sm font-semibold text-[#102A43] hover:text-[#2864A8]">
                    {item.title}
                  </Link>
                  <p className="text-xs text-[#728096]">{item.conditionLabel} · {item.commissionRate}% fee included</p>
                  <p className="mt-1 tabular-nums text-base font-bold text-[#102A43]">{formatCurrency(item.buyerPrice)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  className="rounded-lg p-2 text-[#728096] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="text-base font-semibold text-[#102A43]">Order Summary</h2>
              <div className="mt-4 flex justify-between border-t border-[#E2E8F0] pt-4 text-sm">
                <span className="text-[#728096]">Total (incl. fees)</span>
                <span className="tabular-nums text-lg font-bold text-[#102A43]">{formatCurrency(total)}</span>
              </div>
              <Button variant="navy" size="lg" className="mt-5 w-full" isLoading={checkingOut} onClick={handleCheckout}>
                <CreditCard className="h-4 w-4" />
                Checkout (Sandbox)
              </Button>
              <p className="mt-3 text-center text-[11px] text-[#728096]">
                Prices & availability are re-verified server-side before order creation.
              </p>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
