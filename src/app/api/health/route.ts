import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPaymentProviderConfig } from "@/lib/payments/adapter";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  let supabaseConnected = false;
  let migrationsApplied = false;
  let migrationMessage = "";

  if (url && anonKey) {
    try {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.from("upscycle_schools").select("id").limit(1);
      supabaseConnected = true;
      if (!error) {
        migrationsApplied = true;
        migrationMessage = "UPCYCLE schema is live on Supabase.";
      } else if (
        error.code === "42P01" ||
        error.message?.includes("does not exist") ||
        error.message?.includes("schema cache")
      ) {
        migrationsApplied = false;
        migrationMessage =
          "Connected to existing Supabase project (ddxuxndirhdtpeoyudfj), but UPCYCLE SQL migrations have not yet been executed in the SQL Editor.";
      } else {
        migrationMessage = error.message;
      }
    } catch (err) {
      migrationMessage = err instanceof Error ? err.message : "Unknown error";
    }
  }

  return NextResponse.json({
    ok: true,
    project: "UPCYCLE",
    supabaseProjectRef: url.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1] || null,
    supabaseConnected,
    migrationsApplied,
    migrationMessage,
    hasServiceRoleKey: hasServiceKey,
    payment: getPaymentProviderConfig(),
    timestamp: new Date().toISOString(),
  });
}
