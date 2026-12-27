"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/marketplace";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Welcome back to UPCYCLE");
      router.push(next);
      router.refresh();
    } catch {
      toast.error("Unable to sign in right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FC] px-4 py-12">
      <Link href="/" className="mb-8">
        <Logo variant="dark" size={36} />
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-semibold text-[#102A43]">Sign in to UPCYCLE</h1>
        <p className="mt-1 text-sm text-[#728096]">
          Access the private community marketplace, reservations, and dashboards.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#263746]">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@school.edu"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-3 text-sm text-[#102A43] focus:border-[#2864A8] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-xs font-medium text-[#263746]">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs font-medium text-[#2864A8] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-3 text-sm text-[#102A43] focus:border-[#2864A8] focus:bg-white focus:outline-none"
            />
          </div>
          <Button type="submit" variant="navy" size="lg" className="w-full" isLoading={loading}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#728096]">
          New to UPCYCLE?{" "}
          <Link href="/register" className="font-medium text-[#2864A8] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F9FC]" />}>
      <LoginForm />
    </Suspense>
  );
}
