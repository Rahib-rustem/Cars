'use client';

import { useId } from 'react';
import type { CustomsOrigin } from '@cars/types';
import { InfoTooltip } from '@cars/ui/components';
import { CustomsIcon } from '@cars/ui/icons';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { CustomsDutyBreakdownList } from '@/modules/customs/components/CustomsDutyBreakdownList';
import { formatAzn, toAzn } from '@/modules/customs/lib/customsFormat';
import type { ListingFormState } from './listingFormSchema';
import { useCustomsDutyPreview } from './useCustomsDutyPreview';

type CostFormFields = Pick<
  ListingFormState,
  | 'availableByOrder'
  | 'fuelType'
  | 'engineSize'
  | 'year'
  | 'price'
  | 'priceCurrency'
  | 'customsOrigin'
>;

interface Props {
  form: CostFormFields;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

/** Two-option segmented control (a radiogroup), compact enough to sit inside a card. */
function OriginSwitch({
  value,
  onChange,
  labelledBy,
}: {
  value: CustomsOrigin | '';
  onChange: (origin: CustomsOrigin) => void;
  labelledBy: string;
}) {
  const { t } = useI18n();
  const options: { value: CustomsOrigin; label: string }[] = [
    { value: 'OTHER', label: t('listing.orderCosts.origin.otherShort') },
    { value: 'FREE_TRADE', label: t('listing.orderCosts.origin.freeTradeShort') },
  ];
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-2 gap-2">
      {options.map((o) => {
        const selected = value === o.value;
        return (
          // Selected = the brand "selected" border (same as a chosen card), no fill; unselected =
          // light grey border. A white-on-grey pill was too subtle to tell which one is chosen.
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600/40 focus-visible:ring-offset-1',
              selected
                ? 'border-primary-600 bg-white text-gray-900 ring-1 ring-primary-600'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * By-order price (2026-11-04, as on the source): the price is always the delivered-to-Baku price and
 * the system computes customs — no dealer choice. The dealer only says where the car comes from; the
 * estimate and the ≈ total buyers will see are previewed here (recomputed on the server after save).
 */
export function ListingOrderCostsField({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const originLabelId = useId();
  const preview = useCustomsDutyPreview(form);
  if (!form.availableByOrder) return null;

  const originError = errors.includes('customsOrigin');
  const priceAzn = toAzn(Number(form.price), form.priceCurrency);

  return (
    <section
      id="listing-section-order-costs"
      aria-labelledby="order-costs-title"
      data-testid="order-cost-customs"
      className="scroll-mt-28 space-y-3 rounded-xl border border-gray-200 bg-white p-3.5"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600" aria-hidden>
          <CustomsIcon size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span id="order-costs-title" className="block text-sm font-semibold leading-snug text-gray-900">
            {t('listing.orderPrice.title')}
          </span>
          <span className="mt-0.5 block text-xs leading-snug text-gray-500">{t('listing.orderPrice.hint')}</span>
        </span>
      </div>

      <div className="space-y-1.5">
        <p id={originLabelId} className="flex items-center gap-1 text-xs font-medium text-gray-700">
          {t('listing.orderCosts.origin.label')}
          <InfoTooltip text={t('customs.form.originHint')} portal bubbleClassName="w-72" />
        </p>
        <OriginSwitch
          value={form.customsOrigin}
          onChange={(customsOrigin) => onChange({ customsOrigin })}
          labelledBy={originLabelId}
        />
        {originError ? <p className="text-xs text-red-600">{t('listing.validation.customsOrigin')}</p> : null}
      </div>

      <div aria-live="polite" className="space-y-1 rounded-lg bg-gray-50 px-3 py-2.5 text-sm">
        {preview.status === 'ready' ? (
          <>
            <p className="flex items-baseline justify-between gap-3">
              <span className="flex items-center gap-1 text-gray-600">
                {t('order.price.customs')}
                <InfoTooltip
                  label={t('customs.breakdown.show')}
                  portal
                  bubbleClassName="w-80 max-w-[calc(100vw-2rem)]"
                  text={
                    <span className="block space-y-2">
                      <span className="block font-semibold text-white">{t('customs.breakdown.title')}</span>
                      <CustomsDutyBreakdownList
                        lineItems={preview.estimate.lineItems}
                        total={preview.estimate.totalAzn}
                        customsValue={preview.estimate.customsValueAzn}
                        tone="dark"
                      />
                      <span className="block text-[11px] leading-snug text-white/60">
                        {t('customs.estimate.disclaimer')} {t('listing.customs.estimate.serverNote')}
                      </span>
                    </span>
                  }
                />
              </span>
              <span data-testid="order-cost-customs-amount" className="font-semibold tabular-nums text-gray-900">
                ≈ {formatAzn(preview.estimate.totalAzn)}
              </span>
            </p>
            {priceAzn != null ? (
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-gray-900">{t('order.price.total')}</span>
                <span data-testid="order-cost-total" className="font-bold tabular-nums text-gray-900">
                  ≈ {formatAzn(priceAzn + preview.estimate.totalAzn)}
                </span>
              </p>
            ) : null}
          </>
        ) : (
          <p
            className={cn(
              'text-xs',
              preview.status === 'unavailable' || preview.status === 'needsSpecs' ? 'text-amber-700' : 'text-gray-500',
            )}
          >
            {preview.status === 'needsOrigin'
              ? t('listing.orderCosts.origin.needed')
              : preview.status === 'needsSpecs'
                ? t('listing.customs.estimate.needsSpecs')
                : preview.status === 'unavailable'
                  ? t('listing.customs.estimate.unavailable')
                  : t('listing.customs.estimate.loading')}
          </p>
        )}
      </div>
    </section>
  );
}
