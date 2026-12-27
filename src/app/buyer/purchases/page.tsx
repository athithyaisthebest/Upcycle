"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { BUYER_NAV } from "@/app/buyer/page";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { Order } from "@/types/database";

export default function BuyerPurchasesPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    supabase
      .from("upscycle_orders")
      .select("*, items:upscycle_order_items(*)")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders((data || []) as Order[]));
  }, [user]);

  return (
    <DashboardShell title="Buyer Portal" subtitle="My Purchases" items={BUYER_NAV}>
      <h1 className="mb-6 text-2xl font-semibold text-[#102A43]">My Purchases</h1>
      {orders.length === 0 ? (
        <EmptyState
          title="No purchases yet"
          description="Your completed online and thrift-room purchases will appear here with full receipts."
          actionLabel="Explore Marketplace"
          actionHref="/marketplace"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#102A43]">{o.order_number}</p>
                  <p className="text-xs text-[#728096]">{formatDateTime(o.created_at)} · {o.channel.replace(/_/g, " ")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={o.status} />
                  <span className="tabular-nums text-lg font-bold text-[#102A43]">{formatCurrency(o.total_amount)}</span>
                </div>
              </div>
              {o.items?.map((item) => (
                <div key={item.id} className="mt-3 flex justify-between text-sm text-[#263746]">
                  <span>{item.product_title_snapshot}</span>
                  <span className="tabular-nums text-xs text-[#728096]">
                    Item {formatCurrency(item.seller_asking_price)} + Fee {formatCurrency(item.commission_amount)} ({item.commission_rate_snapshot}%)
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
