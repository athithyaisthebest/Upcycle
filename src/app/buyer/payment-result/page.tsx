import React, { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";

function PaymentResultContent() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-semibold text-[#102A43]">Sandbox Payment Confirmed</h1>
      <p className="mt-2 text-sm text-[#728096]">
        Your transaction was recorded in sandbox mode with an immutable commission snapshot and
        inventory lock. No real funds were charged.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/buyer/purchases">
          <Button variant="navy">View Purchases</Button>
        </Link>
        <Link href="/marketplace">
          <Button variant="outline">Keep Browsing</Button>
        </Link>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <Suspense fallback={<div />}>
          <PaymentResultContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
