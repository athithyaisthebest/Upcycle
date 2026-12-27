import React from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function Footer() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#102A43] text-[#DCEAF7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo variant="light" size={32} />
            <p className="max-w-xs text-sm leading-relaxed text-[#DCEAF7]/80">
              Good Things Deserve Another Life. Discover. Reuse. Resell. A private, physically
              verified community recommerce marketplace.
            </p>
          </div>

          <div>
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">
              Marketplace
            </h4>
            <ul className="space-y-2.5 text-sm text-[#DCEAF7]/80">
              <li><Link href="/marketplace" className="hover:text-white">Explore All Items</Link></li>
              <li><Link href="/categories" className="hover:text-white">Browse Categories</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link href="/sell" className="hover:text-white">Sell on UPCYCLE</Link></li>
              <li><Link href="/about" className="hover:text-white">About &amp; Team</Link></li>
              <li><Link href="/impact" className="hover:text-white">Background &amp; SDGs</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">
              Support
            </h4>
            <ul className="space-y-2.5 text-sm text-[#DCEAF7]/80">
              <li><Link href="/help" className="hover:text-white">Help Centre</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Thrift Room</Link></li>
              <li><Link href="/buyer" className="hover:text-white">Buyer Dashboard</Link></li>
              <li><Link href="/seller" className="hover:text-white">Seller Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">
              Policies &amp; Docs
            </h4>
            <ul className="space-y-2.5 text-sm text-[#DCEAF7]/80">
              <li><Link href="/policies/prohibited-products" className="hover:text-white">Prohibited Products</Link></li>
              <li><Link href="/policies/verification-standard" className="hover:text-white">Verification Standard</Link></li>
              <li><Link href="/policies/community-guidelines" className="hover:text-white">Community Guidelines</Link></li>
              <li><Link href="/policies/returns-refunds" className="hover:text-white">Returns &amp; Refunds</Link></li>
              <li><Link href="/policies/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-white">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#DCEAF7]/65 sm:flex-row sm:items-center">
          <p>Â© {new Date().getFullYear()} UPCYCLE. All rights reserved.</p>
          <p>Sandbox payment mode active until provider credentials and onboarding are completed.</p>
        </div>
      </div>
    </footer>
  );
}
