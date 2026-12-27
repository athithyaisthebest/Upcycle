"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShieldCheck, Star, Package } from "lucide-react";
import { CONDITION_LABELS, type Product } from "@/types/database";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/components/providers/CartProvider";
import { Badge } from "@/components/ui/Badge";

export function ProductCard({ product }: { product: Product }) {
  const { isWishlisted, toggleWishlist } = useCart();
  const wishlisted = isWishlisted(product.id);

  const primaryImage =
    product.images?.find((i) => i.is_primary)?.public_url ||
    product.images?.[0]?.public_url ||
    "";

  const isVerified =
    product.verification_status === "approved" ||
    product.verification_status === "approved_with_corrections";

  const displayPrice = product.display_price ?? product.asking_price;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white transition-all duration-200 hover:border-[#6E91B8]/60 hover:shadow-sm">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F6FB]">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#6E91B8]">
              <Package className="h-10 w-10 stroke-[1.5]" />
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#263746] shadow-xs backdrop-blur-xs transition-colors hover:bg-white cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${wishlisted ? "fill-[#2864A8] text-[#2864A8]" : "text-[#263746]"}`}
          />
        </button>

        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          {isVerified ? (
            <Badge tone="navy" className="bg-[#102A43]/90 backdrop-blur-xs">
              <ShieldCheck className="h-3 w-3 text-[#DCEAF7]" />
              Physically Verified
            </Badge>
          ) : (
            <Badge tone="amber">Seller Assessed</Badge>
          )}
          {product.status === "reserved" && <Badge tone="amber">Reserved</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[#728096]">
          <span className="truncate font-medium uppercase tracking-wide">
            {product.category?.name || "Marketplace"}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[#102A43]">
            <Star className="h-3 w-3 fill-[#2864A8] text-[#2864A8]" />
            {product.verifier_quality_rating ?? product.seller_quality_rating}/5
          </span>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#102A43] transition-colors group-hover:text-[#2864A8]"
        >
          {product.title}
        </Link>

        <p className="mt-1 text-xs text-[#728096]">
          {CONDITION_LABELS[product.condition_declared] || product.condition_declared}
          {product.brand ? ` · ${product.brand}` : ""}
        </p>

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-3">
          <div>
            <span className="tabular-nums text-lg font-bold text-[#102A43]">
              {formatCurrency(displayPrice)}
            </span>
            {product.display_price && product.display_price > product.asking_price && (
              <span className="ml-1.5 text-[11px] text-[#728096]">incl. fee</span>
            )}
          </div>
          <span className="text-xs font-medium text-[#2864A8]">
            {product.status === "available" ? "View →" : "Details →"}
          </span>
        </div>
      </div>
    </article>
  );
}
