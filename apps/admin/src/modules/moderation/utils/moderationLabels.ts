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

export function confidenceLabel(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  return `${Math.round(value * 100)}%`;
}
