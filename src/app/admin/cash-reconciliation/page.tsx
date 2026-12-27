"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";

export default function AdminCashReconciliationPage() {
  const { user } = useAuth();
  const [openingBalance, setOpeningBalance] = useState("1000");
  const [cashSales, setCashSales] = useState(0);
  const [cashRefunds, setCashRefunds] = useState(0);
  const [adjustments, setAdjustments] = useState("0");
  const [deposits, setDeposits] = useState("0");
  const [actualClosing, setActualClosing] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const today = new Date().toISOString().slice(0, 10);
    supabase
      .from("upscycle_cash_transactions")
      .select("transaction_type, amount")
      .gte("created_at", `${today}T00:00:00Z`)
      .then(({ data }) => {
        const rows = data || [];
        setCashSales(rows.filter((r) => r.transaction_type === "cash_sale").reduce((s, r) => s + Number(r.amount), 0));
        setCashRefunds(rows.filter((r) => r.transaction_type === "cash_refund").reduce((s, r) => s + Number(r.amount), 0));
      });
  }, []);

  const expectedClosing =
    (Number(openingBalance) || 0) +
    cashSales -
    cashRefunds +
    (Number(adjustments) || 0) -
    (Number(deposits) || 0);
  const actualNum = actualClosing === "" ? expectedClosing : Number(actualClosing) || 0;
  const difference = actualNum - expectedClosing;

  const handleConfirm = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const today = new Date().toISOString().slice(0, 10);
      const { error } = await supabase.from("upscycle_cash_reconciliations").upsert(
        {
          reconciliation_date: today,
          opening_balance: Number(openingBalance) || 0,
          cash_sales: cashSales,
          cash_refunds: cashRefunds,
          adjustments: Number(adjustments) || 0,
          deposits_transfers: Number(deposits) || 0,
          expected_closing_balance: expectedClosing,
          actual_closing_balance: actualNum,
          difference,
          status: Math.abs(difference) > 0.01 ? "flagged" : "confirmed",
          notes,
          confirmed_by: user.id,
          confirmed_at: new Date().toISOString(),
        },
        { onConflict: "reconciliation_date" }
      );
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Daily cash reconciliation recorded.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell title="Admin Console" subtitle="Cash Reconciliation" items={ADMIN_NAV}>
      <h1 className="mb-2 text-2xl font-semibold text-[#102A43]">Daily Cash Reconciliation</h1>
      <p className="mb-6 text-sm text-[#728096]">
        Verify physical cash drawer balances against immutable POS cash transactions.
      </p>

      <div className="max-w-2xl space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#263746]">Opening Balance (₹)</label>
            <input type="number" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#263746]">Cash Sales Today (auto)</label>
            <input disabled value={formatCurrency(cashSales)} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F1F6FB] px-3 text-sm font-semibold text-[#102A43]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#263746]">Cash Refunds Today (auto)</label>
            <input disabled value={formatCurrency(cashRefunds)} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F1F6FB] px-3 text-sm font-semibold text-[#102A43]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#263746]">Authorised Adjustments (₹)</label>
            <input type="number" value={adjustments} onChange={(e) => setAdjustments(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#263746]">Deposits / Transfers Out (₹)</label>
            <input type="number" value={deposits} onChange={(e) => setDeposits(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#263746]">Actual Counted Cash (₹)</label>
            <input type="number" value={actualClosing} onChange={(e) => setActualClosing(e.target.value)} placeholder={String(expectedClosing)} className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-[#F1F6FB] p-4 text-sm">
          <span>Expected Closing: <strong>{formatCurrency(expectedClosing)}</strong></span>
          <span className={Math.abs(difference) > 0.01 ? "font-semibold text-red-700" : "font-semibold text-emerald-700"}>
            Difference: {formatCurrency(difference)}
          </span>
        </div>

        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reconciliation notes…" className="w-full rounded-lg border border-[#E2E8F0] p-3 text-sm" />
        <Button variant="navy" isLoading={saving} onClick={handleConfirm}>Confirm Daily Reconciliation</Button>
      </div>
    </DashboardShell>
  );
}
