"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

interface DisputeRow {
  id: string;
  dispute_number: string;
  reason: string;
  description: string;
  status: string;
  created_at: string;
}

export default function AdminDisputesPage() {
  const [rows, setRows] = useState<DisputeRow[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase.from("upscycle_disputes").select("*").order("created_at", { ascending: false }).then(({ data }) => {
      setRows((data || []) as DisputeRow[]);
    });
  }, []);

  return (
    <DashboardShell title="Admin Console" subtitle="Disputes & Refunds" items={ADMIN_NAV}>
      <h1 className="mb-6 text-2xl font-semibold text-[#102A43]">Disputes & Refund Reviews</h1>
      <div className="rounded-xl border border-[#E2E8F0] bg-white">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#728096]">No open disputes.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {rows.map((d) => (
              <div key={d.id} className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#2864A8]">{d.dispute_number}</p>
                  <p className="mt-0.5 text-sm font-semibold capitalize text-[#102A43]">{d.reason.replace(/_/g, " ")}</p>
                  <p className="mt-1 text-xs text-[#728096]">{d.description}</p>
                </div>
                <div className="text-right">
                  <StatusBadge status={d.status} />
                  <p className="mt-1 text-[11px] text-[#728096]">{formatDate(d.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
