'use client';

import type { ReactNode } from 'react';
import { Switch } from '@cars/ui/data-table';
import { InfoTooltip } from '@cars/ui/components';
import { CheckCircleIcon } from '@cars/ui/icons';
import { cn, RadioGroup, RadioGroupItem } from '@/design-system';
import type { CustomsOrigin } from '@cars/types';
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
  | 'costsEnabled'
  | 'customsOrigin'
  | 'transportIncluded'
>;

interface Props {
  form: CostFormFields;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

function CostRow({
  active,
  children,
  testId,
}: {
  active: boolean;
  children: ReactNode;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      data-active={active}
      className={cn(
        'flex flex-col gap-2 rounded-lg border p-3 transition-colors',
        active ? 'border-primary-200 bg-primary-50/40' : 'border-gray-200 bg-white',
      )}
    >
      {children}
    </div>
  );
}

/**
 * By-order listing: one question first — "add customs and shipping costs to the price?" — so
 * ticking Sifarişlə doesn't dump the whole costs process on the dealer. Switched on, it reveals:
 * where the car comes from (pre-selected "other countries"; free-trade zeroes the import duty), the customs
 * estimate computed from fields already filled, and whether shipping (cargo) is in the price —
 * a plain switch, no amount. Preview only:
 * the figure buyers see is recomputed on the server after save.
 */
export function ListingOrderCostsField({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const preview = useCustomsDutyPreview(form);
  if (!form.availableByOrder) return null;

  const originError = errors.includes('customsOrigin');
  const customsAzn = preview.status === 'ready' ? preview.estimate.totalAzn : null;
  const priceAzn = toAzn(Number(form.price), form.priceCurrency);
  const total = priceAzn != null && customsAzn != null ? priceAzn + customsAzn : null;

  return (
    <section
      id="listing-section-order-costs"
      aria-labelledby="order-costs-title"
      className="scroll-mt-28 space-y-3 rounded-xl border border-gray-200 bg-gray-50/60 p-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p id="order-costs-title" className="text-sm font-semibold text-gray-900">
            {t('listing.orderCosts.question')}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">{t('listing.orderCosts.questionHint')}</p>
        </div>
        <Switch
          aria-label={t('listing.orderCosts.question')}
          checked={form.costsEnabled}
          onChange={(e) => onChange({ costsEnabled: e.target.checked })}
          className="shrink-0 pt-0.5"
        />
      </div>

      {form.costsEnabled ? (
      <>
      <fieldset
        aria-invalid={originError || undefined}
        className={cn(
          'space-y-2 rounded-lg border bg-white p-3',
          originError ? 'border-red-300' : 'border-gray-200',
        )}
      >
        <legend className="float-left mb-2 flex w-full items-center gap-1 text-sm font-medium text-gray-900">
          {t('listing.orderCosts.origin.label')}
          <InfoTooltip text={t('customs.form.originHint')} portal bubbleClassName="w-72" />
        </legend>
        <RadioGroup
          name="customsOrigin"
          aria-label={t('listing.orderCosts.origin.label')}
          value={form.customsOrigin}
          onValueChange={(customsOrigin) => onChange({ customsOrigin: customsOrigin as CustomsOrigin })}
          className="clear-both grid gap-2 sm:grid-cols-2"
        >
          <RadioGroupItem value="OTHER" label={t('customs.form.origin.other')} />
          <RadioGroupItem value="FREE_TRADE" label={t('customs.form.origin.freeTrade')} />
        </RadioGroup>
        {originError ? <p className="text-xs text-red-600">{t('listing.validation.customsOrigin')}</p> : null}
      </fieldset>

      <div className="grid items-start gap-3 sm:grid-cols-2">
        {/* Part of the one switch above — no separate customs toggle. */}
        <CostRow active testId="order-cost-customs">
          <p className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
            <CheckCircleIcon size={18} className="shrink-0 text-primary-600" aria-hidden />
            {t('listing.orderCosts.customs.label')}
          </p>
          <p className="text-xs text-gray-500">{t('listing.orderCosts.customs.sub')}</p>
          <div aria-live="polite" className="text-sm">
            {preview.status === 'needsOrigin' ? (
              <p className="text-xs text-gray-500">{t('listing.orderCosts.origin.needed')}</p>
            ) : preview.status === 'needsSpecs' ? (
              <p className="text-xs text-amber-700">{t('listing.customs.estimate.needsSpecs')}</p>
            ) : preview.status === 'loading' ? (
              <p className="text-xs text-gray-500">{t('listing.customs.estimate.loading')}</p>
            ) : preview.status === 'unavailable' ? (
              <p className="text-xs text-amber-700">{t('listing.customs.estimate.unavailable')}</p>
            ) : preview.status === 'ready' ? (
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-gray-600">
                  {t('customs.estimate.label')}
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
                <span
                  data-testid="order-cost-customs-amount"
                  className="shrink-0 font-semibold tabular-nums text-gray-900"
                >
                  ≈ {formatAzn(preview.estimate.totalAzn)}
                </span>
              </div>
            ) : null}
          </div>
        </CostRow>

        <CostRow active={form.transportIncluded} testId="order-cost-transport">
          <Switch
            checked={form.transportIncluded}
            onChange={(e) => onChange({ transportIncluded: e.target.checked })}
            label={<span className="font-medium text-gray-900">{t('listing.orderCosts.transport.label')}</span>}
          />
          <p className="text-xs text-gray-500">
            {form.transportIncluded ? t('listing.orderCosts.transport.onSub') : t('listing.orderCosts.transport.offSub')}
          </p>
        </CostRow>
      </div>

      {/* What the buyer will actually read on the listing — makes the choice concrete. */}
      <div data-testid="order-costs-summary" className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-inset ring-gray-200">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="text-xs text-gray-500">
            {t('listing.orderCosts.summary')}:{' '}
            {t('listing.orderCosts.summary.price')} + {t('listing.orderCosts.customs.label')}
            {' · '}
            {form.transportIncluded ? t('customs.extra.transportIncluded') : t('customs.extra.transportNotIncluded')}
          </span>
          <span className="whitespace-nowrap font-semibold tabular-nums text-gray-900">
            {t('listing.orderCosts.summary.total')}:{' '}
            <span data-testid="order-costs-summary-total">{total != null ? `≈ ${formatAzn(total)}` : '—'}</span>
          </span>
        </div>
      </div>
      </>
      ) : (
        <p data-testid="order-costs-off" className="text-xs text-gray-500">{t('listing.orderCosts.offNote')}</p>
      )}
    </section>
  );
}
