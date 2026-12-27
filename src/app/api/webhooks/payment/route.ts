import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/adapter";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-upscycle-signature") || req.headers.get("x-razorpay-signature");

  const isValid = verifyWebhookSignature(rawBody, signature);
  if (!isValid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventId = String(payload.event_id || payload.id || "");
  const eventType = String(payload.event_type || payload.event || "unknown");

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        ok: true,
        signature_valid: true,
        event_id: eventId,
        note: "SUPABASE_SERVICE_ROLE_KEY not configured; webhook verified but not persisted.",
      },
      { status: 202 }
    );
  }

  // Idempotent event log
  const { error: insertErr } = await admin.from("upscycle_payment_events").insert({
    provider: String(payload.provider || "sandbox"),
    event_id: eventId,
    event_type: eventType,
    signature_valid: true,
    payload,
    processed: false,
  });

  if (insertErr && insertErr.code === "23505") {
    return NextResponse.json({ ok: true, idempotent_replay: true, event_id: eventId });
  }

  // If payment.captured event contains order details, invoke atomic sale completion
  if (eventType === "payment.captured" && payload.product_id && payload.buyer_id) {
    const { data: saleRes } = await admin.rpc("upscycle_complete_sale", {
      p_product_id: String(payload.product_id),
      p_buyer_id: String(payload.buyer_id),
      p_channel: "online",
      p_payment_method: String(payload.provider || "sandbox") === "sandbox" ? "sandbox" : "online_gateway",
      p_amount_received: Number(payload.amount || 0),
      p_idempotency_key: eventId,
      p_provider: String(payload.provider || "sandbox"),
      p_provider_payment_id: String(payload.provider_payment_id || eventId),
    });

    await admin
      .from("upscycle_payment_events")
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq("event_id", eventId);

    return NextResponse.json({ ok: true, event_id: eventId, sale: saleRes });
  }

  return NextResponse.json({ ok: true, event_id: eventId, event_type: eventType });
}
