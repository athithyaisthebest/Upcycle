import crypto from "crypto";

export type PaymentProviderMode = "sandbox" | "razorpay" | "cashfree";

export interface PaymentIntentInput {
  orderNumber: string;
  amount: number;
  currency?: string;
  buyerEmail: string;
  buyerName: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}

export interface PaymentIntentResult {
  provider: PaymentProviderMode;
  providerOrderId: string;
  status: "created" | "pending";
  amount: number;
  currency: string;
  liveMode: boolean;
  requiresExternalActivation: boolean;
  message: string;
}

export function getPaymentProviderConfig() {
  const mode = (process.env.PAYMENT_PROVIDER_MODE || "sandbox") as PaymentProviderMode;
  const key = process.env.PAYMENT_PROVIDER_KEY || "";
  const secret = process.env.PAYMENT_PROVIDER_SECRET || "";
  const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET || "";
  const liveEnabled =
    process.env.NEXT_PUBLIC_PAYMENT_LIVE_ENABLED === "true" &&
    mode !== "sandbox" &&
    Boolean(key && secret && webhookSecret);

  const activeMode: PaymentProviderMode = liveEnabled ? mode : "sandbox";

  return {
    mode: activeMode,
    configuredMode: mode,
    hasCredentials: Boolean(key && secret),
    hasWebhookSecret: Boolean(webhookSecret),
    liveEnabled,
  };
}

/**
 * Create a payment intent via the active provider adapter.
 * Live mode remains disabled until credentials, webhook secret, and
 * approved marketplace settlement onboarding are explicitly enabled.
 */
export async function createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
  const cfg = getPaymentProviderConfig();
  const currency = input.currency || "INR";

  if (!cfg.liveEnabled) {
    return {
      provider: "sandbox",
      providerOrderId: `sbx_${input.orderNumber}_${Date.now()}`,
      status: "created",
      amount: input.amount,
      currency,
      liveMode: false,
      requiresExternalActivation: cfg.configuredMode !== "sandbox" && !cfg.hasCredentials,
      message:
        "Sandbox payment session created. Live payments stay disabled until provider credentials and marketplace settlement onboarding are activated.",
    };
  }

  // Provider integration scaffold for Razorpay / Cashfree when activated
  return {
    provider: cfg.mode,
    providerOrderId: `${cfg.mode}_${input.orderNumber}`,
    status: "pending",
    amount: input.amount,
    currency,
    liveMode: true,
    requiresExternalActivation: false,
    message: `Payment order prepared with ${cfg.mode}.`,
  };
}

/**
 * Timing-safe HMAC-SHA256 webhook signature verification.
 */
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET || "upscycle-sandbox-webhook-secret";
  if (!signatureHeader) return false;

  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Sign a sandbox payload (server-side test helper for E2E verification).
 */
export function signSandboxWebhook(rawBody: string): string {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET || "upscycle-sandbox-webhook-secret";
  return crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}
