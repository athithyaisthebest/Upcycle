"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ADMIN_NAV } from "@/components/admin/AdminNav";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

export default function AdminOverviewPage() {
  const { user, isStaff, loading } = useAuth();
  const [metrics, setMetrics] = useState({
    totalListings: 0,
    availableInventory: 0,
    awaitingVerification: 0,
    totalOrders: 0,
    onlineSales: 0,
    cashSales: 0,
    gmv: 0,
    commissionRevenue: 0,
  });

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("upscycle_products").select("id, status, asking_price"),
      supabase.from("upscycle_orders").select("id, channel, payment_method, total_amount, commission_total, status"),
    ]).then(([prodRes, ordRes]) => {
      const products = prodRes.data || [];
      const orders = (ordRes.data || []).filter((o) => ["paid", "completed"].includes(o.status));

      const onlineSales = orders
        .filter((o) => o.channel === "online")
        .reduce((s, o) => s + Number(o.total_amount), 0);
      const cashSales = orders
        .filter((o) => o.payment_method === "cash")
        .reduce((s, o) => s + Number(o.total_amount), 0);
      const gmv = orders.reduce((s, o) => s + Number(o.total_amount), 0);
      const commissionRevenue = orders.reduce((s, o) => s + Number(o.commission_total), 0);

      setMetrics({
        totalListings: products.length,
        availableInventory: products.filter((p) => p.status === "available").length,
        awaitingVerification: products.filter((p) =>
          ["awaiting_deposit", "received", "awaiting_verification", "under_verification"].includes(p.status)
        ).length,
        totalOrders: orders.length,
        onlineSales,
        cashSales,
        gmv,
        commissionRevenue,
      });
    });
  }, []);

  const chartData = [
    { name: "Online Sales", amount: metrics.onlineSales },
    { name: "Cash / POS", amount: metrics.cashSales },
    { name: "Commission", amount: metrics.commissionRevenue },
  ];

  return (
    <DashboardShell title="Admin Console" subtitle="Operations & Analytics" items={ADMIN_NAV}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
            Control Center
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#102A43]">Administrator Overview</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="blue">Sandbox Payment Mode</Badge>
          <Link href="/admin/pos" className="rounded-lg bg-[#102A43] px-4 py-2 text-sm font-medium text-white hover:bg-[#163A5F]">
            Open POS Terminal
          </Link>
        </div>
      </div>

      {!loading && user && !isStaff && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Your current account does not hold a staff role. Backend RLS policies restrict write operations
          to authorised administrators and operators.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Listings", value: String(metrics.totalListings) },
          { label: "Available Inventory", value: String(metrics.availableInventory) },
          { label: "Awaiting Verification", value: String(metrics.awaitingVerification) },
          { label: "Total Completed Orders", value: String(metrics.totalOrders) },
          { label: "Gross Merchandise Value", value: formatCurrency(metrics.gmv) },
          { label: "Commission Revenue", value: formatCurrency(metrics.commissionRevenue) },
          { label: "Online Sales", value: formatCurrency(metrics.onlineSales) },
          { label: "Cash / POS Sales", value: formatCurrency(metrics.cashSales) },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-medium text-[#728096]">{card.label}</p>
            <p className="mt-2 tabular-nums text-2xl font-bold text-[#102A43]">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-[#E2E8F0] bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-[#102A43]">Revenue Channel Breakdown</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: "#728096", fontSize: 12 }} />
              <YAxis tick={{ fill: "#728096", fontSize: 12 }} />
              <Tooltip
                formatter={(val) => formatCurrency(Number(val))}
                contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0" }}
              />
              <Bar dataKey="amount" fill="#2864A8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashboardShell>
  );
}
