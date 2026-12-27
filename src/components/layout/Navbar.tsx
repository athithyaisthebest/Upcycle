"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/marketplace", label: "Discover" },
  { href: "/categories", label: "Categories" },
  { href: "/impact", label: "Impact" },
  { href: "/about", label: "About" },
  { href: "/seller/listings/new", label: "Sell an Item" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, isStaff, signOut } = useAuth();
  const { cart, wishlistIds } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/marketplace");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Logo */}
        <Link href="/" className="shrink-0 focus:outline-none">
          <Logo variant="dark" size={32} />
        </Link>

        {/* Center: Primary navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap text-sm font-medium transition-colors hover:text-[#2864A8]",
                  active ? "text-[#102A43]" : "text-[#728096]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search marketplace"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#263746] transition-colors hover:bg-[#F1F6FB] hover:text-[#102A43] cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link
            href="/buyer/wishlist"
            aria-label="Wishlist"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#263746] transition-colors hover:bg-[#F1F6FB] hover:text-[#102A43]"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2864A8] px-1 text-[10px] font-semibold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/buyer/cart"
            aria-label="Shopping cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#263746] transition-colors hover:bg-[#F1F6FB] hover:text-[#102A43]"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {cart.length > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#102A43] px-1 text-[10px] font-semibold text-white">
                {cart.length}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="flex h-9 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 text-sm font-medium text-[#102A43] transition-colors hover:bg-[#F1F6FB] cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102A43] text-[11px] font-semibold text-white">
                  {(profile?.full_name || user.email || "U")[0].toUpperCase()}
                </span>
                <span className="hidden max-w-[100px] truncate lg:inline">
                  {profile?.full_name || "Account"}
                </span>
              </button>

              {accountOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setAccountOpen(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-60 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                    <div className="border-b border-[#E2E8F0] px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-[#102A43]">
                        {profile?.full_name || "Member"}
                      </p>
                      <p className="truncate text-xs text-[#728096]">{user.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        href="/buyer"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#263746] hover:bg-[#F1F6FB]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#2864A8]" />
                        Buyer Dashboard
                      </Link>
                      <Link
                        href="/seller"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#263746] hover:bg-[#F1F6FB]"
                      >
                        <Store className="h-4 w-4 text-[#2864A8]" />
                        Seller Dashboard
                      </Link>
                      {isStaff && (
                        <Link
                          href="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#102A43] hover:bg-[#DCEAF7]/60"
                        >
                          <ShieldCheck className="h-4 w-4 text-[#2864A8]" />
                          Admin Console
                        </Link>
                      )}
                      <Link
                        href="/buyer/settings"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#263746] hover:bg-[#F1F6FB]"
                      >
                        <User className="h-4 w-4 text-[#728096]" />
                        Profile Settings
                      </Link>
                    </div>
                    <div className="border-t border-[#E2E8F0] pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          setAccountOpen(false);
                          await signOut();
                          router.push("/");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden h-9 items-center whitespace-nowrap rounded-lg bg-[#102A43] px-4 text-sm font-medium text-white transition-colors hover:bg-[#163A5F] sm:inline-flex"
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#263746] hover:bg-[#F1F6FB] md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E2E8F0] bg-[#F7F9FC]">
          <form
            onSubmit={handleSearch}
            className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6"
          >
            <Search className="h-4 w-4 shrink-0 text-[#728096]" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search electronics, books, jackets, instruments, brand or model…"
              className="h-10 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#102A43] placeholder:text-[#728096] focus:border-[#2864A8] focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#2864A8] px-4 text-sm font-medium text-white hover:bg-[#163A5F] cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#102A43] hover:bg-[#F1F6FB]"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-[#E2E8F0]" />
            {user ? (
              <>
                <Link href="/buyer" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 text-sm text-[#263746] hover:bg-[#F1F6FB]">
                  Buyer Dashboard
                </Link>
                <Link href="/seller" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 text-sm text-[#263746] hover:bg-[#F1F6FB]">
                  Seller Dashboard
                </Link>
                {isStaff && (
                  <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#2864A8] hover:bg-[#F1F6FB]">
                    Admin Console
                  </Link>
                )}
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-[#102A43] py-2.5 text-center text-sm font-medium text-white"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-[#E2E8F0] py-2.5 text-center text-sm font-medium text-[#102A43]"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
