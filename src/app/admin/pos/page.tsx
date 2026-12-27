"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Search, CreditCard, Banknote, CheckCircle2 } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types/database";

export default function AdminPOSPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [method, setMethod] = useState<"cash" | "upi_pos" | "card_pos">("cash");
  const [amountReceived, setAmountReceived] = useState("");
  const [receipt, setReceipt] = useState<{ order_number: string; total_amount: number; change_given: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadProducts = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("upscycle_products")
      .select("*")
      .in("status", ["available", "reserved"])
      .order("created_at", { ascending: false })
      .limit(40);
    setProducts((data || []) as Product[]);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.listing_code.toLowerCase().includes(q);
  });

  const due = Number(selected?.display_price ?? selected?.asking_price ?? 0);
  const change = Math.max(0, (Number(amountReceived) || 0) - due);

  const handleCompleteSale = async () => {
    if (!selected || !user) return;
    const received = Number(amountReceived) || due;
    if (received < due) {
      toast.error("Amount received is less than total due.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("upscycle_complete_sale", {
        p_product_id: selected.id,
        p_buyer_id: user.id,
        p_channel: "in_person_pos",
        p_payment_method: method,
        p_amount_received: received,
        p_idempotency_key: `pos_${selected.id}_${Date.now()}`,
        p_processed_by: user.id,
        p_provider: method === "cash" ? "cash" : "in_person_digital",
        p_notes: "Physical POS sale recorded",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      const res = data as { ok: boolean; order_number: string; total_amount: number; change_given: number; message?: string };
      if (!res.ok) {
        toast.error(res.message || "Sale could not be completed.");
        return;
      }
      setReceipt({ order_number: res.order_number, total_amount: res.total_amount, change_given: res.change_given });
      toast.success(`Sale recorded! Receipt ${res.order_number}`);
      setSelected(null);
      setAmountReceived("");
      loadProducts();
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell title="Admin Console" subtitle="Physical POS Terminal" items={ADMIN_NAV}>
      <h1 className="mb-2 text-2xl font-semibold text-[#102A43]">Physical POS Terminal</h1>
      <p className="mb-6 text-sm text-[#728096]">
        Fast checkout for walk-in buyers and in-person reservations. Cash sales flow directly into daily reconciliation.
      </p>

      {receipt && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>
              Receipt <strong>{receipt.order_number}</strong> completed — Total {formatCurrency(receipt.total_amount)}, Change {formatCurrency(receipt.change_given)}.
            </span>
          </div>
          <button type="button" onClick={() => setReceipt(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#728096]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search item title or listing code…"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pr-4 pl-10 text-sm focus:border-[#2864A8] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#728096]">
                No available or reserved items found.
              </div>
            ) : (
              filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setAmountReceived(String(p.display_price ?? p.asking_price));
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border p-4 text-left cursor-pointer ${
                    selected?.id === p.id ? "border-[#2864A8] bg-[#F1F6FB]" : "border-[#E2E8F0] bg-white"
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs text-[#2864A8]">{p.listing_code}</p>
                    <p className="font-semibold text-[#102A43]">{p.title}</p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums font-bold text-[#102A43]">{formatCurrency(p.display_price ?? p.asking_price)}</p>
                    <StatusBadge status={p.status} />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-base font-semibold text-[#102A43]">Complete Transaction</h2>
            {!selected ? (
              <p className="mt-4 text-sm text-[#728096]">Select an available or reserved item from the left.</p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-lg bg-[#F7F9FC] p-3 text-sm">
                  <p className="font-semibold text-[#102A43]">{selected.title}</p>
                  <p className="mt-1 tabular-nums text-2xl font-bold text-[#102A43]">{formatCurrency(due)}</p>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-[#263746]">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "cash", label: "Cash", icon: Banknote },
                      { id: "upi_pos", label: "UPI POS", icon: CreditCard },
                      { id: "card_pos", label: "Card POS", icon: CreditCard },
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id as "cash" | "upi_pos" | "card_pos")}
                          className={`flex flex-col items-center gap-1 rounded-lg border py-2.5 text-xs font-medium cursor-pointer ${
                            method === m.id ? "border-[#2864A8] bg-[#DCEAF7] text-[#102A43]" : "border-[#E2E8F0] text-[#728096]"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#263746]">Amount Received (₹)</label>
                  <input
                    type="number"
                    value={amountReceived}
                    onChange={(e) => setAmountReceived(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#E2E8F0] px-3 text-lg font-semibold text-[#102A43]"
                  />
                  {method === "cash" && (
                    <p className="mt-1 text-xs text-[#728096]">Change due: <strong>{formatCurrency(change)}</strong></p>
                  )}
                </div>

                <Button variant="navy" size="lg" className="w-full" isLoading={busy} onClick={handleCompleteSale}>
                  Confirm Sale & Issue Receipt
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
