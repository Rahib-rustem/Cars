'use client';

import { useId, type ReactNode } from 'react';
import type { CustomsOrigin } from '@cars/types';
import { InfoTooltip } from '@cars/ui/components';
import { CheckIcon, CustomsIcon } from '@cars/ui/icons';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { CustomsDutyBreakdownList } from '@/modules/customs/components/CustomsDutyBreakdownList';
import { formatGroupedDigits } from '@cars/shared';
import { formatAzn, toAzn } from '@/modules/customs/lib/customsFormat';
import { bakuDeliveryOf, type ListingFormState } from './listingFormSchema';
import { PriceCurrencyField } from './PriceCurrencyField';
import { useCustomsDutyPreview } from './useCustomsDutyPreview';

type CostFormFields = Pick<
  ListingFormState,
  | 'availableByOrder'
  | 'fuelType'
  | 'engineSize'
  | 'year'
  | 'price'
  | 'priceCurrency'
  | 'customsIncluded'
  | 'customsOrigin'
  | 'bakuDeliveryPrice'
  | 'bakuDeliveryPriceCurrency'
>;

interface Props {
  form: CostFormFields;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

/**
 * One "is X included in the price?" card. Both cards share this exact anatomy — icon, checkbox
 * title, one-line description — and only the checked state reveals a body, set off by a divider,
 * so the two read as a pair instead of one busy card next to one bare one.
 */
function CostCard({
  testId,
  icon,
  title,
  description,
  checked,
  onToggle,
  children,
  alwaysShowBody = false,
}: {
  testId: string;
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: (checked: boolean) => void;
  children?: ReactNode;
  /** The body follows the checkbox either way (its content changes) instead of only when checked. */
  alwaysShowBody?: boolean;
}) {
  const id = useId();
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;
  return (
    <div
      data-testid={testId}
      data-active={checked}
      className={cn(
        'flex h-full flex-col rounded-xl border bg-white transition-colors',
        checked ? 'border-primary-300 ring-1 ring-primary-100' : 'border-gray-200 hover:border-gray-300',
      )}
    >
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 p-3.5">
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            checked ? 'bg-primary-50 text-primary-600' : 'bg-gray-100 text-gray-500',
          )}
          aria-hidden
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span id={titleId} className="block text-sm font-semibold leading-snug text-gray-900">
            {title}
          </span>
          <span id={descId} className="mt-0.5 block text-xs leading-snug text-gray-500">
            {description}
          </span>
        </span>
        {/* Same look as the design-system Checkbox; native input for a11y. Its name is the title
            only, the description is read as its description. */}
        <span className="relative mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            aria-labelledby={titleId}
            aria-describedby={descId}
            onChange={(e) => onToggle(e.target.checked)}
            className="peer absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-md border border-gray-300 bg-white transition-colors checked:border-primary-600 checked:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600/40 focus-visible:ring-offset-1"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-white opacity-0 transition-opacity peer-checked:opacity-100">
            <CheckIcon size={13} strokeWidth={3} />
          </span>
        </span>
      </label>
      {(checked || alwaysShowBody) && children ? <div className="border-t border-gray-100 px-3.5 pb-3.5 pt-3">{children}</div> : null}
    </div>
  );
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
 * By-order price (2026-11-03, as on the source): the price is always a delivered-to-Baku price;
 * one checkbox, on by default, says whether customs is in it too.
 * - on: the price is the total. The dealer may add the delivered price before customs
 *   ("Bakı təhvili"); buyers then see customs = price − that ("Qiymət nədən ibarətdir").
 * - off: the price is the delivered price; buyers see the customs estimate (where the car comes
 *   from + the State Customs Committee calculator) and the estimated total.
 * Preview only: the estimate buyers see is recomputed on the server after save.
 */
export function ListingOrderCostsField({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const originLabelId = useId();
  const preview = useCustomsDutyPreview(form);
  if (!form.availableByOrder) return null;

  const originError = errors.includes('customsOrigin');
  const deliveryError = errors.includes('bakuDelivery');
  const priceAzn = toAzn(Number(form.price), form.priceCurrency);
  const delivery = bakuDeliveryOf(form);
  const deliveryAzn = delivery == null ? null : toAzn(delivery, form.bakuDeliveryPriceCurrency);
  const customsFromDelivery =
    priceAzn != null && deliveryAzn != null && deliveryAzn <= priceAzn ? priceAzn - deliveryAzn : null;

  return (
    <section
      id="listing-section-order-costs"
      aria-labelledby="order-costs-title"
      className="scroll-mt-28 space-y-3"
    >
      <p id="order-costs-title" className="text-sm font-semibold text-gray-900">
        {t('listing.orderPrice.title')}
      </p>

      <CostCard
        testId="order-cost-customs"
        icon={<CustomsIcon size={18} />}
        title={t('listing.orderPrice.customsIncluded')}
        description={form.customsIncluded ? t('listing.orderPrice.includedHint') : t('listing.orderPrice.notIncludedHint')}
        checked={form.customsIncluded}
        onToggle={(customsIncluded) => onChange({ customsIncluded })}
        alwaysShowBody
      >
        {form.customsIncluded ? (
          <div className="space-y-2">
            <PriceCurrencyField
              label={t('listing.orderPrice.delivery.label')}
              price={form.bakuDeliveryPrice}
              currency={form.bakuDeliveryPriceCurrency}
              error={deliveryError ? t('listing.orderPrice.deliveryAbovePrice') : undefined}
              onPriceChange={(bakuDeliveryPrice) => onChange({ bakuDeliveryPrice })}
              onCurrencyChange={(bakuDeliveryPriceCurrency) => onChange({ bakuDeliveryPriceCurrency })}
            />
            {customsFromDelivery != null ? (
              <p data-testid="order-cost-customs-from-delivery" aria-live="polite" className="flex items-baseline justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-sm">
                <span className="text-gray-600">{t('order.price.customs')}</span>
                <span className="font-semibold tabular-nums text-gray-900">≈ {formatGroupedDigits(Math.round(customsFromDelivery))} ₼</span>
              </p>
            ) : (
              <p className="text-xs text-gray-500">{t('listing.orderPrice.delivery.hint')}</p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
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
                      {t('order.price.customsEstimated')}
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
          </div>
        )}
      </CostCard>
    </section>
  );
}
