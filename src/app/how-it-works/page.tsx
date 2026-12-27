import React from "react";
import Link from "next/link";
import { ShieldCheck, Store, CreditCard, MapPin, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";

export default function HowItWorksPage() {
  const steps = [
    {
      icon: Store,
      title: "1. List your item online",
      text: "Any permitted physical product can be listed. Add real photographs, a clear description, condition, defects, a 1â€“5 self-assessed quality rating, and your asking price. You'll see the exact commission and your net payable immediately.",
    },
    {
      icon: ShieldCheck,
      title: "2. Deposit & Physical Verification",
      text: "Drop the item off at the campus thrift room. An operator records intake, assigns a unique QR inventory code and storage bay, and performs an independent verification check. Both the seller's rating and UPCYCLE's rating are displayed separately.",
    },
    {
      icon: CreditCard,
      title: "3. Buy Online",
      text: "Buyers can purchase verified items directly online with transparent commission breakdown. Transactions are protected by idempotency keys and database-level concurrency locking to prevent double sales.",
    },
    {
      icon: MapPin,
      title: "4. Or Request to Pay in Person",
      text: "Buyers can reserve an available item for 48 hours, inspect it physically at the thrift room, and pay via cash or digital POS. Unclaimed reservations expire automatically and return to inventory.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">How It Works</p>
        <h1 className="mt-1 text-3xl font-semibold text-[#102A43] sm:text-4xl">
          Simple, Accountable Recommerce.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#728096]">
          UPCYCLE pairs an online marketplace with a physical thrift room so every buyer knows what
          they&apos;re getting and every seller gets transparent accounting.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="rounded-xl border border-[#E2E8F0] bg-white p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#DCEAF7] text-[#102A43]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold text-[#102A43]">{s.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#728096]">{s.text}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-xl border border-[#DCEAF7] bg-[#F1F6FB] p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#102A43]">
            <CheckCircle2 className="h-5 w-5 text-[#2864A8]" />
            Example Commission Formula
          </h3>
          <p className="mt-2 text-sm text-[#263746]">
            If a seller sets an asking price of <strong>â‚¹500</strong> and the category commission
            rate is <strong>10%</strong>, the platform fee is <strong>â‚¹50</strong>. The buyer pays{" "}
            <strong>â‚¹550</strong> and the seller&apos;s recorded net payable is{" "}
            <strong>â‚¹500</strong>. Historical transactions keep their exact commission snapshot even
            if rates change later.
          </p>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/marketplace">
            <Button variant="navy">Explore Marketplace</Button>
          </Link>
          <Link href="/seller/listings/new">
            <Button variant="outline">Sell an Item</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
