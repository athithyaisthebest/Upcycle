import React from "react";
import Link from "next/link";
import {
  Leaf,
  Recycle,
  ShieldCheck,
  GraduationCap,
  TrendingUp,
  Building2,
  Handshake,
  ArrowRight,
  CheckCircle2,
  Globe,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StaggerGrid, StaggerItem } from "@/components/motion/MotionPrimitives";

export const metadata = {
  title: "Background & UN SDG Impact",
  description:
    "How UPCYCLE advances circular recommerce, reduces community waste, builds trust through physical verification, and aligns with the United Nations Sustainable Development Goals (SDGs).",
};

const SDGS = [
  {
    number: "SDG 12",
    title: "Responsible Consumption & Production",
    icon: Recycle,
    color: "bg-[#102A43] text-white",
    summary:
      "Target 12.5 aims to substantially reduce waste generation through prevention, reduction, recycling, and reuse.",
    howUpscycleHelps:
      "Every completed transaction on UPCYCLE extends the usable lifecycle of an existing physical product â€” electronics, fashion, furniture, books, sports equipment, or hobby gear â€” directly displacing demand for brand-new manufacturing and packaging waste.",
  },
  {
    number: "SDG 13",
    title: "Climate Action",
    icon: Leaf,
    color: "bg-[#163A5F] text-white",
    summary:
      "Manufacturing, shipping, and disposing of consumer goods drive a significant share of global greenhouse gas emissions.",
    howUpscycleHelps:
      "By facilitating local, campus-based peer reuse with a central physical thrift room, UPCYCLE cuts both embodied carbon (avoided new production) and last-mile delivery emissions compared with traditional e-commerce.",
  },
  {
    number: "SDG 8",
    title: "Decent Work & Economic Growth",
    icon: TrendingUp,
    color: "bg-[#2864A8] text-white",
    summary:
      "Promotes sustainable, inclusive economic growth, financial literacy, and practical entrepreneurship.",
    howUpscycleHelps:
      "Members recover real value from items they no longer use through transparent commission snapshots, verifiable settlement ledgers, and hands-on experience running thrift-room verification, inventory, and POS operations.",
  },
  {
    number: "SDG 4",
    title: "Quality Education & Accessibility",
    icon: GraduationCap,
    color: "bg-[#477EBA] text-white",
    summary:
      "Supports inclusive access to learning tools, technology, literature, and creative equipment.",
    howUpscycleHelps:
      "Verified pre-loved calculators, headphones, keyboards, art supplies, instruments, and books become significantly more affordable for students and families without sacrificing reliability.",
  },
  {
    number: "SDG 11",
    title: "Sustainable Cities & Communities",
    icon: Building2,
    color: "bg-[#DCEAF7] text-[#102A43]",
    summary:
      "Builds cleaner, more resource-efficient, resilient local communities with reduced solid waste.",
    howUpscycleHelps:
      "Our thrift room turns idle household and campus items into a shared circular resource hub â€” keeping usable goods circulating locally instead of accumulating in storage or entering municipal waste streams.",
  },
  {
    number: "SDG 17",
    title: "Partnerships for the Goals",
    icon: Handshake,
    color: "bg-[#F1F6FB] text-[#102A43] border border-[#DCEAF7]",
    summary:
      "Strengthens implementation through transparent collaboration between communities, educators, and guardians.",
    howUpscycleHelps:
      "By combining student leadership, school oversight, guardian consent workflows, and auditable financial tooling, UPCYCLE provides a replicable blueprint that partner communities can operate responsibly.",
  },
];

export default function ImpactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#DCEAF7_0%,transparent_55%)]" />
          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
            <Badge tone="blue" className="mb-4">
              <Globe className="h-3 w-3" />
              Background &amp; Sustainability Mission
            </Badge>
            <h1 className="max-w-4xl font-[family-name:var(--font-manrope)] text-3xl font-semibold leading-tight tracking-tight text-[#102A43] sm:text-5xl">
              Why Recommerce Needs Trust â€” And How UPCYCLE Delivers It.
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-[#728096] sm:text-lg">
              Most pre-loved goods aren&apos;t broken â€” they&apos;re simply stranded. Anonymous
              classifieds suffer from scams, misleading photos, no-shows, and awkward meetups.
              UPCYCLE solves the friction by placing a real, accountable physical thrift room at
              the heart of a modern digital marketplace.
            </p>
          </div>
        </section>

        {/* The Problem vs The UPCYCLE Model */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
                The Problem With Status Quo
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-[#102A43]">
                Why Great Things End Up Unused
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#263746]">
                {[
                  "High-friction peer chats and unreliable handoffs discourage families from reselling usable goods.",
                  "Self-reported item conditions without independent checks erode buyer trust.",
                  "Students and households overpay for brand-new electronics, apparel, instruments, and books that already exist nearby.",
                  "Unregulated online listings expose communities to counterfeit, prohibited, or unsafe products.",
                  "Informal cash deals leave zero audit trail for commissions, seller payouts, or dispute resolution.",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#DCEAF7] bg-[#F1F6FB] p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
                The UPCYCLE Solution
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-[#102A43]">
                Circular Commerce Built on Verification
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#163A5F]">
                {[
                  "Every listed item is physically deposited and checked by authorised operators before going live.",
                  "Both Seller Assessed and Physically Verified ratings are displayed separately for total honesty.",
                  "Buyers choose convenience (Buy Online) or confidence (Request to Pay in Person after inspecting).",
                  "Database-level transaction locking eliminates double sales and duplicate reservations.",
                  "Automated commission snapshots, cash reconciliation, and dispute policies create institutional-grade trust.",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2864A8]" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* UN SDGs Section */}
        <section className="border-y border-[#E2E8F0] bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
                Global Alignment
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#102A43] sm:text-3xl">
                United Nations Sustainable Development Goals (SDGs)
              </h2>
              <p className="mt-2 text-sm text-[#728096]">
                UPCYCLE translates sustainability theory into measurable, everyday community action
                across six interconnected UN SDGs.
              </p>
            </div>

            <StaggerGrid className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {SDGS.map((sdg) => {
                const Icon = sdg.icon;
                return (
                  <StaggerItem
                    key={sdg.number}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC]"
                  >
                    <div className={`flex items-center justify-between px-5 py-4 ${sdg.color}`}>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest opacity-85">
                          {sdg.number}
                        </p>
                        <h3 className="mt-0.5 text-base font-semibold leading-snug">{sdg.title}</h3>
                      </div>
                      <Icon className="h-7 w-7 shrink-0 opacity-90" />
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-5 text-sm">
                      <p className="font-medium text-[#102A43]">{sdg.summary}</p>
                      <p className="leading-relaxed text-[#728096]">{sdg.howUpscycleHelps}</p>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          </div>
        </section>

        {/* Honest Measurement Note */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#102A43] p-8 text-white sm:p-10">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#DCEAF7]">
                  <ShieldCheck className="h-4 w-4" />
                  Evidence-Based Reporting
                </p>
                <h2 className="text-2xl font-semibold sm:text-3xl">
                  Zero Greenwashing. Real Transaction Data Only.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#DCEAF7]/85">
                  UPCYCLE does not fabricate fake landfill savings or exaggerated carbon claims.
                  Impact metrics are calculated directly from completed, verified database
                  transactions inside the platform so communities always see honest progress.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link href="/marketplace">
                  <Button variant="secondary" size="lg">
                    Explore Marketplace
                  </Button>
                </Link>
                <Link href="/about">
                  <Button variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
                    Meet the Team
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
