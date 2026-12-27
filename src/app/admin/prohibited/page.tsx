"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface KeywordRow {
  id: string;
  keyword: string;
  action: "flag" | "block";
  reason: string;
}

export default function AdminProhibitedPage() {
  const [keywords, setKeywords] = useState<KeywordRow[]>([]);
  const [keyword, setKeyword] = useState("");
  const [action, setAction] = useState<"flag" | "block">("flag");
  const [reason, setReason] = useState("");

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase.from("upscycle_prohibited_keywords").select("*").order("keyword");
    setKeywords((data || []) as KeywordRow[]);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { error } = await supabase.from("upscycle_prohibited_keywords").insert({
      keyword: keyword.toLowerCase().trim(),
      action,
      reason: reason || "Policy restriction",
      is_active: true,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Moderation keyword rule added.");
    setKeyword("");
    setReason("");
    load();
  };

  return (
    <DashboardShell title="Admin Console" subtitle="Prohibited Products" items={ADMIN_NAV}>
      <h1 className="mb-2 text-2xl font-semibold text-[#102A43]">Prohibited Products & Keywords</h1>
      <p className="mb-6 text-sm text-[#728096]">
        Every new listing is scanned server-side against these rules before creation.
      </p>

      <form onSubmit={handleAdd} className="mb-8 grid gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 sm:grid-cols-4 sm:items-end">
        <input required value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Keyword (e.g., vape)" className="h-10 rounded-lg border border-[#E2E8F0] px-3 text-sm" />
        <select value={action} onChange={(e) => setAction(e.target.value as "flag" | "block")} className="h-10 rounded-lg border border-[#E2E8F0] px-3 text-sm">
          <option value="flag">Flag for review</option>
          <option value="block">Block listing</option>
        </select>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Policy reason" className="h-10 rounded-lg border border-[#E2E8F0] px-3 text-sm" />
        <Button type="submit" variant="navy">Add Rule</Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {keywords.map((k) => (
          <div key={k.id} className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm">
            <span className="font-mono font-medium text-[#102A43]">{k.keyword}</span>
            <Badge tone={k.action === "block" ? "red" : "amber"}>{k.action}</Badge>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
