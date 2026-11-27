import { formatPrice } from '@cars/shared';
import { t } from '@/shared/utils/t';

export function moderationDecisionLabel(decision: string | null | undefined): string {
  switch (decision?.toUpperCase()) {
    case 'APPROVE': return t('admin.mod.aiDecision.approve');
    case 'REJECT': return t('admin.mod.aiDecision.reject');
    case 'REVIEW': return t('admin.mod.aiDecision.review');
    case 'FAILED': return t('admin.mod.aiDecision.failed');
    default: return t('admin.mod.aiDecision.pending');
  }
}

export function moderationProviderLabel(provider: string | null | undefined): string | null {
  switch (provider) {
    case 'gemini_flash': return t('admin.mod.aiProvider.gemini');
    case 'fallback_gpt': return t('admin.mod.aiProvider.openaiFallback');
    case 'gpt_vision': return 'OpenAI GPT-4o mini Vision';
    case 'openai_moderation': return t('admin.mod.aiProvider.openaiSafety');
    case 'price_outlier': return t('admin.mod.aiProvider.price');
    case 'rules': return t('admin.mod.aiProvider.rules');
    case 'trust_gate': return t('admin.mod.aiProvider.trust');
    case 'budget_hard_cap': return t('admin.mod.aiProvider.budgetCap');
    case 'model_disagreement': return t('admin.mod.aiProvider.disagreement');
    case 'watermark': return t('admin.mod.aiProvider.watermark');
    case 'disabled': return t('admin.mod.aiProvider.disabled');
    default: return provider || null;
  }
}

/**
 * Readable price-anomaly line for a moderation card, from the listing's moderationRawJson
 * (written by ListingModerationService as {"kind":"PRICE_OUTLIER", price, currency, median,
 * lowerBound, upperBound, comparables}).
 *
 * @param rawJson the car's moderationRawJson
 * @returns the translated range line, the raw text if it is not that JSON, or null when empty
 * @example priceOutlierSummary('{"kind":"PRICE_OUTLIER","price":900,"currency":"AZN","median":38000,"lowerBound":19000,"upperBound":76000,"comparables":12}')
 *   // → 'qiymət 900 AZN, gözlənilən 19 000 AZN – 76 000 AZN (median 38 000 AZN, 12 oxşar elan)'
 */
export function priceOutlierSummary(rawJson: string | null | undefined): string | null {
  if (!rawJson) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(rawJson);
  } catch {
    return rawJson;
  }
  if (data?.kind !== 'PRICE_OUTLIER') return typeof data?.text === 'string' ? data.text : rawJson;
  const currency = typeof data.currency === 'string' ? data.currency : 'AZN';
  const money = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? formatPrice(v, currency) : '—');
  return t('admin.mod.priceOutlier.range', {
    price: money(data.price),
    lower: money(data.lowerBound),
    upper: money(data.upperBound),
    median: money(data.median),
    count: String(data.comparables ?? '—'),
  });
}

export function confidenceLabel(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  return `${Math.round(value * 100)}%`;
}
