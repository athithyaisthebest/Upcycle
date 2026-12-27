"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, ShoppingBag, Clock, Heart, Bell, Settings, ArrowRight } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Order, Reservation } from "@/types/database";

export const BUYER_NAV = [
  { href: "/buyer", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/buyer/purchases", label: "My Purchases", icon: <ShoppingBag className="h-4 w-4" /> },
  { href: "/buyer/reservations", label: "Reservations", icon: <Clock className="h-4 w-4" /> },
  { href: "/buyer/wishlist", label: "Wishlist", icon: <Heart className="h-4 w-4" /> },
  { href: "/buyer/cart", label: "Shopping Cart", icon: <ShoppingBag className="h-4 w-4" /> },
  { href: "/buyer/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
  { href: "/buyer/settings", label: "Profile Settings", icon: <Settings className="h-4 w-4" /> },
];

export default function BuyerDashboardPage() {
  const { user, profile, loading } = useAuth();
  const { cart, wishlistIds } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    supabase
      .from("upscycle_orders")
      .select("*")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setOrders((data || []) as Order[]));

    supabase
      .from("upscycle_reservations")
      .select("*")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setReservations((data || []) as Reservation[]));
  }, [user]);

  return (
    <DashboardShell title="Buyer Portal" subtitle={profile?.full_name || "Community Member"} items={BUYER_NAV}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#102A43]">
            Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
          </h1>
          <p className="mt-1 text-sm text-[#728096]">
            Track your online orders, thrift-room reservations, and saved items.
          </p>
        </div>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#102A43] px-4 py-2 text-sm font-medium text-white hover:bg-[#163A5F]"
        >
          Browse Marketplace <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!loading && !user ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
          <p className="text-sm text-[#728096]">Please sign in to view your buyer dashboard.</p>
          <Link href="/login?next=/buyer" className="mt-4 inline-block rounded-lg bg-[#2864A8] px-5 py-2 text-sm font-medium text-white">
            Sign in
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Purchases", value: orders.length },
              { label: "Active Reservations", value: reservations.filter((r) => r.status === "active").length },
              { label: "Saved in Wishlist", value: wishlistIds.length },
              { label: "Items in Cart", value: cart.length },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <p className="text-xs font-medium text-[#728096]">{stat.label}</p>
                <p className="mt-2 tabular-nums text-2xl font-bold text-[#102A43]">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#102A43]">Recent Purchases</h2>
                <Link href="/buyer/purchases" className="text-xs font-medium text-[#2864A8]">View all</Link>
              </div>
              {orders.length === 0 ? (
                <p className="text-sm text-[#728096]">No purchases yet.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] p-3 text-sm">
                      <div>
                        <p className="font-mono font-medium text-[#102A43]">{o.order_number}</p>
                        <p className="text-xs text-[#728096]">{formatDate(o.created_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className="tabular-nums font-semibold text-[#102A43]">{formatCurrency(o.total_amount)}</p>
                        <StatusBadge status={o.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#102A43]">In-Person Reservations</h2>
                <Link href="/buyer/reservations" className="text-xs font-medium text-[#2864A8]">View all</Link>
              </div>
              {reservations.length === 0 ? (
                <p className="text-sm text-[#728096]">No active reservations.</p>
              ) : (
                <div className="space-y-3">
                  {reservations.map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] p-3 text-sm">
                      <div>
                        <p className="font-mono font-medium text-[#102A43]">{r.reservation_code}</p>
                        <p className="text-xs text-[#728096]">Expires {formatDate(r.expires_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className="tabular-nums font-semibold text-[#102A43]">{formatCurrency(r.total_price)}</p>
                        <StatusBadge status={r.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
