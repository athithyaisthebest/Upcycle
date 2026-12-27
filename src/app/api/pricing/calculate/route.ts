import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { calculatePriceBreakdown, resolveCommissionRule } from "@/lib/pricing/commission";
import type { CommissionRule } from "@/types/database";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const askingPrice = Number(body.asking_price);
    const categoryId = body.category_id ? String(body.category_id) : null;

    if (!Number.isFinite(askingPrice) || askingPrice <= 0) {
      return NextResponse.json({ error: "Asking price must be a positive number." }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const { data: rules } = await supabase
      .from("upscycle_commission_rules")
      .select("*")
      .eq("is_active", true);

    const resolved = resolveCommissionRule((rules || []) as CommissionRule[], categoryId);
    const breakdown = calculatePriceBreakdown(askingPrice, resolved.rate, resolved.minimumFee, resolved.ruleId);

    return NextResponse.json({ ...breakdown, rule_name: resolved.name });
  } catch {
    return NextResponse.json({ error: "Unable to calculate pricing." }, { status: 400 });
  }
}
