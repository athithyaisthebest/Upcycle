import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("upscycle_reservations")
    .select("*, product:upscycle_products(id, title, slug, listing_code, condition_declared, images:upscycle_product_images(public_url, is_primary))")
    .eq("buyer_id", authData.user.id)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ reservations: data || [] });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return NextResponse.json({ error: "Please sign in to reserve an item." }, { status: 401 });
  }

  const { product_id, hold_hours = 48 } = await req.json();
  if (!product_id) {
    return NextResponse.json({ error: "product_id is required." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("upscycle_reserve_product", {
    p_product_id: product_id,
    p_buyer_id: authData.user.id,
    p_hold_hours: Number(hold_hours),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const result = data as { ok: boolean; message?: string };
  if (!result?.ok) {
    return NextResponse.json(result, { status: 409 });
  }

  return NextResponse.json(result, { status: 201 });
}
