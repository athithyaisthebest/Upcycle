"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreditCard, MapPin, ShoppingBag, Heart, CheckCircle2, AlertCircle } from "lucide-react";
import type { PriceBreakdown, Product } from "@/types/database";
import { CONDITION_LABELS } from "@/types/database";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { Button } from "@/components/ui/Button";

export function ProductPurchasePanel({
  product,
  pricing,
}: {
  product: Product;
  pricing: PriceBreakdown;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart, isInCart, toggleWishlist, isWishlisted } = useCart();
  const [busy, setBusy] = useState<"online" | "reserve" | null>(null);

  const primaryImage =
    product.images?.find((i) => i.is_primary)?.public_url ||
    product.images?.[0]?.public_url ||
    "";

  const isAvailable = product.status === "available";
  const wishlisted = isWishlisted(product.id);
  const inCart = isInCart(product.id);

  const handleBuyOnline = async () => {
    if (!user) {
      toast.info("Please sign in to buy online.");
      router.push(`/login?next=/product/${product.slug}`);
      return;
    }
    setBusy("online");
    try {
      const idempotencyKey = `chk_${product.id}_${Date.now()}`;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id, idempotency_key: idempotencyKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || data.message || "Unable to complete checkout.");
        return;
      }
      toast.success(`Sandbox payment confirmed! Order ${data.order_number}`);
      router.push(`/buyer/payment-result?status=success&order=${encodeURIComponent(data.order_number || "")}`);
    } catch {
      toast.error("Network error during checkout.");
    } finally {
      setBusy(null);
    }
  };

  const handleReserveInPerson = async () => {
    if (!user) {
      toast.info("Please sign in to request an in-person reservation.");
      router.push(`/login?next=/product/${product.slug}`);
      return;
    }
    setBusy("reserve");
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id, hold_hours: 48 }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || data.message || "Unable to reserve this item.");
        return;
      }
      toast.success(`Reserved! Code: ${data.reservation_code}`);
      router.push(`/buyer/reservations`);
    } catch {
      toast.error("Network error while creating reservation.");
    } finally {
      setBusy(null);
    }
  };

  const handleAddToCart = () => {
    addToCart({
      productId: product.id,
      title: product.title,
      slug: product.slug,
      imageUrl: primaryImage,
      askingPrice: pricing.asking_price,
      buyerPrice: pricing.buyer_total,
      commissionRate: pricing.commission_rate,
      conditionLabel: CONDITION_LABELS[product.condition_declared] || product.condition_declared,
    });
    toast.success("Added to cart");
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
      {/* Transparent Price Breakdown */}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="tabular-nums text-3xl font-bold text-[#102A43]">
            {formatCurrency(pricing.buyer_total)}
          </span>
          <span className="rounded-md bg-[#F1F6FB] px-2.5 py-1 text-xs font-medium text-[#2864A8]">
            {isAvailable ? "Available Now" : product.status.replace(/_/g, " ")}
          </span>
        </div>

        <div className="mt-4 space-y-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] p-3.5 text-xs">
          <div className="flex justify-between text-[#263746]">
            <span>Item price (Seller receives)</span>
            <span className="tabular-nums font-medium">{formatCurrency(pricing.asking_price)}</span>
          </div>
          <div className="flex justify-between text-[#263746]">
            <span>Platform fee ({pricing.commission_rate}%)</span>
            <span className="tabular-nums font-medium">{formatCurrency(pricing.commission_amount)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E2E8F0] pt-1.5 font-semibold text-[#102A43]">
            <span>Total buyer pays</span>
            <span className="tabular-nums">{formatCurrency(pricing.buyer_total)}</span>
          </div>
        </div>
      </div>

      {/* Purchase Options */}
      {isAvailable ? (
        <div className="space-y-2.5">
          <Button
            variant="navy"
            size="lg"
            className="w-full"
            isLoading={busy === "online"}
            disabled={busy !== null}
            onClick={handleBuyOnline}
          >
            <CreditCard className="h-4 w-4" />
            Buy Online (Sandbox)
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            isLoading={busy === "reserve"}
            disabled={busy !== null}
            onClick={handleReserveInPerson}
          >
            <MapPin className="h-4 w-4" />
            Request to Pay in Person
          </Button>

          <div className="flex gap-2.5 pt-1">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={handleAddToCart}
              disabled={inCart}
            >
              <ShoppingBag className="h-4 w-4" />
              {inCart ? "In Cart" : "Add to Cart"}
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
            >
              <Heart className={`h-4 w-4 ${wishlisted ? "fill-[#2864A8] text-[#2864A8]" : ""}`} />
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This item is currently <strong>{product.status.replace(/_/g, " ")}</strong> and cannot
            be purchased right now.
          </p>
        </div>
      )}

      <div className="space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#728096]">
        <p className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2864A8]" />
          48-hour hold for in-person inspection at the campus thrift room.
        </p>
        <p className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2864A8]" />
          Double-sale protection enforced at the database transaction layer.
        </p>
      </div>
    </div>
  );
}
