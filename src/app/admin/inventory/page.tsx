"use client";

import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/ui/Badge";

interface InvRow {
  id: string;
  inventory_code: string;
  qr_payload: string;
  status: string;
  product?: { title: string; listing_code: string } | null;
  location?: { code: string; room: string; shelf: string } | null;
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InvRow[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("upscycle_inventory_items")
      .select("*, product:upscycle_products(title,listing_code), location:upscycle_inventory_locations(code,room,shelf)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setItems((data || []) as InvRow[]));
  }, []);

  return (
    <DashboardShell title="Admin Console" subtitle="Thrift-Room Inventory" items={ADMIN_NAV}>
      <h1 className="mb-2 text-2xl font-semibold text-[#102A43]">Thrift-Room Inventory</h1>
      <p className="mb-6 text-sm text-[#728096]">
        Unique QR inventory tags, storage bay assignments, and real-time item statuses.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#728096]">
            No inventory items tagged yet. Approve items in the Verification Queue to auto-generate QR inventory codes.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex items-start gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="shrink-0 rounded-lg border border-[#E2E8F0] bg-white p-1.5">
                <QRCodeSVG value={item.qr_payload} size={64} fgColor="#102A43" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-semibold text-[#2864A8]">{item.inventory_code}</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-[#102A43]">
                  {item.product?.title || "Item"}
                </p>
                <p className="mt-1 text-xs text-[#728096]">
                  Location: {item.location ? `${item.location.room} / ${item.location.shelf}` : "Unassigned"}
                </p>
                <div className="mt-2">
                  <StatusBadge status={item.status} />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
