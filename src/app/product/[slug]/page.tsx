import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck, Star, AlertTriangle, Package } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/Badge";
import { ProductPurchasePanel } from "@/components/products/ProductPurchasePanel";
import { getActiveCommissionRules, getProductBySlug } from "@/lib/database/queries";
import { calculatePriceBreakdown, resolveCommissionRule } from "@/lib/pricing/commission";
import { CONDITION_LABELS, QUALITY_RATING_GUIDE } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, rules] = await Promise.all([
    getProductBySlug(slug),
    getActiveCommissionRules(),
  ]);

  if (!product) {
    notFound();
  }

  const rule = resolveCommissionRule(rules, product.category_id);
  const pricing = calculatePriceBreakdown(
    product.asking_price,
    rule.rate,
    rule.minimumFee,
    rule.ruleId
  );

  const images = [...(product.images || [])].sort((a, b) => a.sort_order - b.sort_order);
  const isVerified =
    product.verification_status === "approved" ||
    product.verification_status === "approved_with_corrections";

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2 text-xs text-[#728096]">
          <Link href="/marketplace" className="inline-flex items-center gap-1 hover:text-[#102A43]">
            <ArrowLeft className="h-3.5 w-3.5" />
            Marketplace
          </Link>
          <span>/</span>
          {product.category && (
            <>
              <Link href={`/categories/${product.category.slug}`} className="hover:text-[#102A43]">
                {product.category.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="truncate text-[#102A43]">{product.title}</span>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Gallery */}
          <div className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              {images[0]?.public_url ? (
                <img
                  src={images[0].public_url}
                  alt={product.title}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#F1F6FB] text-[#6E91B8]">
                  <Package className="h-16 w-16 stroke-[1.2]" />
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.slice(1).map((img) => (
                  <div
                    key={img.id}
                    className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white"
                  >
                    <img
                      src={img.public_url}
                      alt={img.alt_text || product.title}
                      className="aspect-square w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Description & Specifications */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-[#102A43]">Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#263746]">
                  {product.description}
                </p>
              </div>

              <div className="grid gap-3 border-t border-[#E2E8F0] pt-5 sm:grid-cols-2">
                <div className="rounded-lg bg-[#F7F9FC] p-3">
                  <p className="text-[11px] uppercase tracking-wide text-[#728096]">Listing Code</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#102A43]">
                    {product.listing_code}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F7F9FC] p-3">
                  <p className="text-[11px] uppercase tracking-wide text-[#728096]">Condition</p>
                  <p className="mt-0.5 text-sm font-medium text-[#102A43]">
                    {CONDITION_LABELS[product.condition_declared]}
                  </p>
                </div>
                {product.brand && (
                  <div className="rounded-lg bg-[#F7F9FC] p-3">
                    <p className="text-[11px] uppercase tracking-wide text-[#728096]">Brand</p>
                    <p className="mt-0.5 text-sm font-medium text-[#102A43]">{product.brand}</p>
                  </div>
                )}
                {product.model && (
                  <div className="rounded-lg bg-[#F7F9FC] p-3">
                    <p className="text-[11px] uppercase tracking-wide text-[#728096]">Model</p>
                    <p className="mt-0.5 text-sm font-medium text-[#102A43]">{product.model}</p>
                  </div>
                )}
                {product.attributes?.map((attr, idx) => (
                  <div key={idx} className="rounded-lg bg-[#F7F9FC] p-3">
                    <p className="text-[11px] uppercase tracking-wide text-[#728096]">
                      {attr.attribute_name}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#102A43]">
                      {attr.attribute_value}
                    </p>
                  </div>
                ))}
              </div>

              {(product.defects_disclosure?.length > 0 || product.defect_notes) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4" />
                    Defect Disclosure
                  </div>
                  {product.defects_disclosure?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {product.defects_disclosure.map((d) => (
                        <Badge key={d} tone="amber">
                          {d}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {product.defect_notes && (
                    <p className="mt-2 text-xs text-amber-900/90">{product.defect_notes}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Title, Dual Assessments & Purchase Panel */}
          <div className="space-y-5 lg:col-span-5">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge tone="blue">{product.category?.name || "General"}</Badge>
                {isVerified ? (
                  <Badge tone="navy">
                    <ShieldCheck className="h-3 w-3" />
                    Physically Verified by UPCYCLE
                  </Badge>
                ) : (
                  <Badge tone="amber">Seller Assessed</Badge>
                )}
              </div>
              <h1 className="text-2xl font-semibold text-[#102A43] sm:text-3xl">
                {product.title}
              </h1>
              <p className="mt-1 text-sm text-[#728096]">
                {CONDITION_LABELS[product.condition_declared]}
                {product.accessories_included ? ` · Includes: ${product.accessories_included}` : ""}
              </p>
            </div>

            <ProductPurchasePanel product={product} pricing={pricing} />

            {/* Dual Quality Assessment Card (ALWAYS displayed separately!) */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#728096]">
                  Seller Assessed
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-[#477EBA] text-[#477EBA]" />
                  <span className="text-lg font-bold text-[#102A43]">
                    {product.seller_quality_rating}/5
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#728096]">
                  {QUALITY_RATING_GUIDE[product.seller_quality_rating]?.label} — self-declared by seller
                </p>
              </div>

              <div className="rounded-xl border border-[#DCEAF7] bg-[#F1F6FB] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2864A8]">
                  UPCYCLE Verification
                </p>
                {product.verifier_quality_rating ? (
                  <>
                    <div className="mt-2 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#102A43]" />
                      <span className="text-lg font-bold text-[#102A43]">
                        {product.verifier_quality_rating}/5
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#163A5F] capitalize">
                      {product.verifier_rating_agreement === "agree"
                        ? "Agreed with seller assessment"
                        : `Verifier ${product.verifier_rating_agreement || "adjusted"} rating`}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-[#728096]">
                    Awaiting independent thrift-room inspection.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
