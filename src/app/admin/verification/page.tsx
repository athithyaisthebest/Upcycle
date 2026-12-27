"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, XCircle, Star } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { formatCurrency, generateCode } from "@/lib/utils";
import type { Product } from "@/types/database";

export default function AdminVerificationPage() {
  const { user } = useAuth();
  const [queue, setQueue] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [verifierRating, setVerifierRating] = useState(4);
  const [agreement, setAgreement] = useState<"agree" | "adjusted" | "disagree">("agree");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("upscycle_products")
      .select("*, category:upscycle_categories(id,name,slug)")
      .in("status", ["awaiting_deposit", "received", "awaiting_verification", "under_verification"])
      .order("created_at", { ascending: true });
    setQueue((data || []) as Product[]);
  };

  useEffect(() => {
    load();
  }, []);

  const selected = queue.find((p) => p.id === selectedId);

  const handleDecision = async (outcome: "approved" | "rejected") => {
    if (!selected || !user) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const invCode = generateCode("INV");

      const { error: prodErr } = await supabase
        .from("upscycle_products")
        .update({
          verifier_quality_rating: verifierRating,
          verifier_rating_agreement: agreement,
          verification_status: outcome,
          status: outcome === "approved" ? "available" : "rejected",
          published_at: outcome === "approved" ? new Date().toISOString() : null,
        })
        .eq("id", selected.id);

      if (prodErr) {
        toast.error(prodErr.message);
        return;
      }

      await supabase.from("upscycle_product_inspections").insert({
        product_id: selected.id,
        inspector_id: user.id,
        identity_verified: true,
        condition_checked: true,
        functionality_checked: true,
        completeness_checked: true,
        photo_accuracy_checked: true,
        description_accuracy_checked: true,
        seller_rating_agreement: agreement,
        verifier_rating: verifierRating,
        outcome,
        notes,
      });

      await supabase.from("upscycle_product_condition_assessments").insert({
        product_id: selected.id,
        assessor_id: user.id,
        assessor_type: "verifier",
        rating: verifierRating,
        condition_label: selected.condition_declared,
        agreement_with_seller: agreement,
        notes,
      });

      if (outcome === "approved") {
        await supabase.from("upscycle_inventory_items").upsert(
          {
            product_id: selected.id,
            seller_id: selected.seller_id,
            inventory_code: invCode,
            qr_payload: `UPCYCLE:${invCode}:${selected.listing_code}`,
            received_by: user.id,
            received_at: new Date().toISOString(),
            status: "available",
          },
          { onConflict: "product_id" }
        );
      }

      toast.success(outcome === "approved" ? `Approved & published! Inventory ${invCode}` : "Listing rejected.");
      setSelectedId(null);
      setNotes("");
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell title="Admin Console" subtitle="Physical Verification Queue" items={ADMIN_NAV}>
      <h1 className="mb-2 text-2xl font-semibold text-[#102A43]">Physical Verification Queue</h1>
      <p className="mb-6 text-sm text-[#728096]">
        Record independent inspections separately from the seller&apos;s self-assessment. Only approved items become available for sale.
      </p>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {queue.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#728096]">
              No items awaiting verification.
            </div>
          ) : (
            queue.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedId(p.id);
                  setVerifierRating(p.seller_quality_rating);
                  setAgreement("agree");
                }}
                className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  selectedId === p.id
                    ? "border-[#2864A8] bg-[#F1F6FB]"
                    : "border-[#E2E8F0] bg-white hover:border-[#6E91B8]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#2864A8]">{p.listing_code}</span>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 font-semibold text-[#102A43]">{p.title}</p>
                <p className="mt-0.5 text-xs text-[#728096]">
                  Seller rating: {p.seller_quality_rating}/5 Â· Asking {formatCurrency(p.asking_price)}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div>
                <h2 className="text-lg font-semibold text-[#102A43]">{selected.title}</h2>
                <p className="mt-1 text-sm text-[#728096]">{selected.description}</p>
              </div>

              <div className="rounded-lg bg-[#F7F9FC] p-4 text-sm">
                <p className="flex items-center gap-1.5 font-medium text-[#102A43]">
                  <Star className="h-4 w-4 fill-[#477EBA] text-[#477EBA]" />
                  Seller Self-Assessment: {selected.seller_quality_rating}/5
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#263746]">Independent Verifier Rating</label>
                  <select
                    value={verifierRating}
                    onChange={(e) => setVerifierRating(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} / 5</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#263746]">Agreement with Seller</label>
                  <select
                    value={agreement}
                    onChange={(e) => setAgreement(e.target.value as "agree" | "adjusted" | "disagree")}
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="agree">Agree with Seller</option>
                    <option value="adjusted">Adjusted Rating</option>
                    <option value="disagree">Disagree with Seller</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#263746]">Verification Notes</label>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] p-3 text-sm" placeholder="Record condition checks, defects observed, accessories verifiedâ€¦" />
              </div>

              <div className="flex gap-3">
                <Button variant="primary" isLoading={busy} onClick={() => handleDecision("approved")}>
                  <ShieldCheck className="h-4 w-4" /> Approve & Publish
                </Button>
                <Button variant="danger" isLoading={busy} onClick={() => handleDecision("rejected")}>
                  <XCircle className="h-4 w-4" /> Reject
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#728096]">
              Select an item from the queue to inspect and verify.
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
