import React from "react";
import { ShieldCheck, Star } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/Badge";
import { QUALITY_RATING_GUIDE } from "@/types/database";

export const metadata = {
  title: "Verification & Quality Rating Standard",
  description: "How UPCYCLE separates Seller Assessed self-ratings from independent physical verification.",
};

export default function VerificationStandardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <Badge tone="blue" className="mb-3">Inspection Framework</Badge>
        <h1 className="text-3xl font-semibold text-[#102A43] sm:text-4xl">
          Verification &amp; Quality Rating Standard
        </h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#728096]">
              <Star className="h-4 w-4 text-[#477EBA]" />
              Seller Assessed
            </p>
            <p className="mt-2 text-sm text-[#263746]">
              Assigned honestly by the seller during listing creation. Never described or displayed
              as independent verification.
            </p>
          </div>
          <div className="rounded-xl border border-[#DCEAF7] bg-[#F1F6FB] p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#2864A8]">
              <ShieldCheck className="h-4 w-4 text-[#102A43]" />
              Physically Verified by UPCYCLE
            </p>
            <p className="mt-2 text-sm text-[#163A5F]">
              Recorded independently at the thrift room after inspecting item identity, condition,
              completeness, photo accuracy, and description accuracy.
            </p>
          </div>
        </div>

        <h2 className="mt-10 mb-4 text-xl font-semibold text-[#102A43]">Five-Point Quality Scale</h2>
        <div className="space-y-3">
          {[5, 4, 3, 2, 1].map((n) => (
            <div key={n} className="flex items-start justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div>
                <p className="text-sm font-semibold text-[#102A43]">
                  {n}/5 â€” {QUALITY_RATING_GUIDE[n].label}
                </p>
                <p className="mt-0.5 text-xs text-[#728096]">{QUALITY_RATING_GUIDE[n].description}</p>
              </div>
              <span className="rounded-full bg-[#F1F6FB] px-2.5 py-0.5 text-xs font-semibold text-[#2864A8]">
                {n} â˜…
              </span>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
