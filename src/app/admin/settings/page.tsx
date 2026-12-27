"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { Badge } from "@/components/ui/Badge";

export default function AdminSettingsPage() {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch("/api/health").then((r) => r.json()).then(setHealth).catch(() => {});
  }, []);

  return (
    <DashboardShell title="Admin Console" subtitle="Platform Settings" items={ADMIN_NAV}>
      <h1 className="mb-6 text-2xl font-semibold text-[#102A43]">Platform & Integration Settings</h1>
      <div className="max-w-2xl space-y-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#102A43]">Existing Supabase Integration</h2>
          <div className="mt-3 space-y-2 text-sm text-[#263746]">
            <p>Project Ref: <code className="rounded bg-[#F1F6FB] px-1.5 py-0.5 font-mono text-xs">{String(health?.supabaseProjectRef || "ddxuxndirhdtpeoyudfj")}</code></p>
            <p>Connection: <Badge tone={health?.supabaseConnected ? "green" : "amber"}>{health?.supabaseConnected ? "Connected" : "Checkingâ€¦"}</Badge></p>
            <p>UPCYCLE Migrations: <Badge tone={health?.migrationsApplied ? "green" : "amber"}>{health?.migrationsApplied ? "Applied" : "Pending SQL execution"}</Badge></p>
            <p>Service Role Key: <Badge tone={health?.hasServiceRoleKey ? "green" : "amber"}>{health?.hasServiceRoleKey ? "Configured server-side" : "Not configured in .env.local"}</Badge></p>
          </div>
          {Boolean(health?.migrationMessage) && (
            <p className="mt-3 rounded-lg bg-[#F7F9FC] p-3 text-xs text-[#728096]">{String(health?.migrationMessage)}</p>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#102A43]">Payment Provider Mode</h2>
          <p className="mt-2 text-sm text-[#728096]">
            Sandbox mode is active by default. Live payments remain disabled until provider
            credentials, webhook secret, and approved marketplace settlement onboarding are
            completed.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
