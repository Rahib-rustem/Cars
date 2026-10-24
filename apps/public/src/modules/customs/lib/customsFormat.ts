import type { CustomsDutyLineItem, PriceCurrency } from '@cars/types';
import { convertForeignToAzn, formatGroupedDigits } from '@cars/shared';
import type { TranslationKey } from '@cars/shared/i18n';

/**
 * "7 478,80 AZN" — deterministic (no Intl), so server and client render identical text;
 * the shared formatPrice rounds to whole manat, which would turn a 5,40 AZN fee into 5.
 */
export function formatAzn(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const negative = value < 0;
  const cents = Math.round(Math.abs(value) * 100);
  const whole = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, '0');
  const grouped = whole === 0 ? '0' : formatGroupedDigits(whole);
  return `${negative ? '-' : ''}${grouped},${fraction} AZN`;
}

/**
 * An amount in AZN so it can be added to the (always-AZN) customs duty; USD/EUR use the site's
 * fixed display rates. Null when missing or not positive.
 */
export function toAzn(amount: number | null | undefined, currency: PriceCurrency | null | undefined): number | null {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return null;
  return convertForeignToAzn(amount, currency) ?? amount;
}

/** Codes the government returned when this integration was built (2026-10-17). */
const LINE_LABEL_KEYS: Record<string, TranslationKey> = {
  '20': 'customs.line.20',
  '32': 'customs.line.32',
  '01': 'customs.line.01',
  '30': 'customs.line.30',
  '05': 'customs.line.05',
  '75': 'customs.line.75',
  '85': 'customs.line.85',
  '56': 'customs.line.56',
  '55': 'customs.line.55',
  '71': 'customs.line.71',
};

/** Translated label for a breakdown line; a code the government adds later falls back to
 * its own (Azerbaijani) label rather than showing a raw key. */
export function customsLineLabel(
  item: CustomsDutyLineItem,
  t: (key: TranslationKey) => string,
): string {
  const key = LINE_LABEL_KEYS[item.code];
  return key ? t(key) : item.name;
}
