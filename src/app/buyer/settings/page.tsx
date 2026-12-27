"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { BUYER_NAV } from "@/app/buyer/page";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export default function BuyerSettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setGrade(profile.grade_or_department || "");
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("upscycle_profiles")
        .upsert({
          id: user.id,
          email: user.email || "",
          full_name: fullName,
          grade_or_department: grade,
        });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Profile updated");
      await refreshProfile();
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell title="Buyer Portal" subtitle="Profile Settings" items={BUYER_NAV}>
      <h1 className="mb-6 text-2xl font-semibold text-[#102A43]">Profile Settings</h1>
      <form onSubmit={handleSave} className="max-w-xl space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#263746]">Email</label>
          <input disabled value={user?.email || ""} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F1F6FB] px-3 text-sm text-[#728096]" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#263746]">Full Name</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#102A43]" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#263746]">Grade / Department</label>
          <input value={grade} onChange={(e) => setGrade(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#102A43]" />
        </div>
        <Button type="submit" variant="navy" isLoading={saving}>Save changes</Button>
      </form>
    </DashboardShell>
  );
}
