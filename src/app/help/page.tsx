import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function HelpPage() {
  const faqs = [
    {
      q: "What items can I sell on UPCYCLE?",
      a: "Almost any permitted physical item in usable condition â€” electronics, clothing, books, furniture, musical instruments, sports gear, collectibles, kitchen items, and hobbies. Prohibited items (weapons, alcohol, vapes, counterfeit goods, digital courses, etc.) are strictly disallowed.",
    },
    {
      q: "What is the difference between Seller Assessed and Physically Verified?",
      a: "When listing, the seller gives an honest 1â€“5 self-rating. When the item arrives at the thrift room, an operator independently checks it and records a separate verification assessment. Both are displayed side by side.",
    },
    {
      q: "How does Request to Pay in Person work?",
      a: "Clicking Request to Pay in Person reserves the item exclusively for you for 48 hours. Visit the thrift room with your Reservation Code to examine it, pay by cash or digital POS, and take it home.",
    },
    {
      q: "When do sellers receive payment?",
      a: "Once an item is sold, the seller's net payable is recorded in their earnings ledger. Settlements are authorised and recorded by administrators (with guardian oversight where required).",
    },
  ];
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">Help Centre</p>
        <h1 className="mt-1 text-3xl font-semibold text-[#102A43]">Frequently Asked Questions</h1>
        <div className="mt-8 space-y-4">
          {faqs.map((f) => (
            <div key={f.q} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="text-base font-semibold text-[#102A43]">{f.q}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#728096]">{f.a}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
