import type { CommissionRule, PriceBreakdown } from "@/types/database";

/**
 * Exact two-decimal rounding using integer paise/minor units to eliminate
 * IEEE-754 floating-point drift in financial calculations.
 */
export function roundMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Calculate buyer price, commission, and seller payable from an asking price
 * and an applicable commission rate + optional minimum fee.
 *
 * Example: asking ₹500 @ 10% => commission ₹50, buyer pays ₹550, seller receives ₹500.
 */
export function calculatePriceBreakdown(
  askingPrice: number,
  ratePercent = 10,
  minimumFee = 0,
  ruleId: string | null = null
): PriceBreakdown {
  const safeAsking = roundMoney(Math.max(0, Number(askingPrice) || 0));
  const safeRate = Math.max(0, Math.min(50, Number(ratePercent) || 0));
  const safeMin = roundMoney(Math.max(0, Number(minimumFee) || 0));

  const rawCommission = roundMoney((safeAsking * safeRate) / 100);
  const commissionAmount = roundMoney(Math.max(rawCommission, safeAsking > 0 ? safeMin : 0));
  const buyerTotal = roundMoney(safeAsking + commissionAmount);

  return {
    asking_price: safeAsking,
    commission_rate: safeRate,
    commission_rule_id: ruleId,
    minimum_fee: safeMin,
    commission_amount: commissionAmount,
    buyer_total: buyerTotal,
    seller_receives: safeAsking,
  };
}

/**
 * Resolve the effective commission rule for a category from a list of rules.
 */
export function resolveCommissionRule(
  rules: CommissionRule[],
  categoryId?: string | null,
  asOf: Date = new Date()
): { rate: number; minimumFee: number; ruleId: string | null; name: string } {
  const now = asOf.getTime();
  const active = rules.filter((r) => {
    if (!r.is_active) return false;
    const from = new Date(r.effective_from).getTime();
    const to = r.effective_to ? new Date(r.effective_to).getTime() : Infinity;
    return from <= now && now <= to;
  });

  if (categoryId) {
    const categoryRule = active.find((r) => r.category_id === categoryId);
    if (categoryRule) {
      return {
        rate: Number(categoryRule.rate_percent),
        minimumFee: Number(categoryRule.minimum_fee || 0),
        ruleId: categoryRule.id,
        name: categoryRule.name,
      };
    }
  }

  const globalRule = active.find((r) => r.is_global_default);
  if (globalRule) {
    return {
      rate: Number(globalRule.rate_percent),
      minimumFee: Number(globalRule.minimum_fee || 0),
      ruleId: globalRule.id,
      name: globalRule.name,
    };
  }

  return { rate: 10, minimumFee: 0, ruleId: null, name: "Default Platform Rate (10%)" };
}
