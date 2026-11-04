'use client';

import { useEffect } from 'react';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useOrderListingEligible } from '@/modules/dashboard/hooks/useOrderListingEligible';
import type { ListingFormState } from './listingFormSchema';
import { FormGroup, FormSection } from './ListingDetailsForm';
import { PriceCurrencyField } from './PriceCurrencyField';
import { PriceOutlierWarning, usePriceAssessment } from './usePriceAssessment';
import { MileageUnitField } from './MileageUnitField';
import { CityGridPicker } from './CityGridPicker';
import { ListingOrderCostsField } from './ListingOrderCostsField';
import { useMissingOrderFieldsText, useOrderLockReason } from './useOrderLockReason';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

const ERROR_KEYS: Record<'price' | 'mileage' | 'location', TranslationKey> = {
  price: 'listing.validation.price',
  mileage: 'listing.validation.mileage',
  location: 'listing.validation.location',
};

/**
 * Price, mileage, city, and listing badges (barter/credit/etc.) — deliberately rendered
 * *after* the photos step in CreateListingView, matching the step indicator's order
 * (Avtomobil → Şəkillər → Qiymət → Əlaqə → Yayımla). Split out of ListingDetailsForm, which
 * only covers the "Avtomobil" step now, so this can sit between Photos and Description in the
 * parent instead of always trailing the vehicle-details block.
 */
export function ListingPriceLocationSection({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const orderListingEligible = useOrderListingEligible();
  const orderLockReason = useOrderLockReason(form);
  const missingOrderFields = useMissingOrderFieldsText(form);
  // same advisory check as the edit form (Step2Specs) — before 2026-10-24 only editing warned
  const priceAssessment = usePriceAssessment(form);

  useEffect(() => {
    if (!orderListingEligible && form.availableByOrder) {
      onChange({ availableByOrder: false });
    }
  }, [orderListingEligible, form.availableByOrder, onChange]);

  function err(key: 'price' | 'mileage' | 'location'): string | undefined {
    return errors.includes(key) ? t(ERROR_KEYS[key]) : undefined;
  }

  return (
    <FormGroup title={t('listing.create.group.listing')}>
      <div id="listing-section-price" className="scroll-mt-28 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormSection id="price" label="" bare>
          <PriceCurrencyField
            price={form.price}
            currency={form.priceCurrency}
            error={err('price')}
            onPriceChange={(price) => onChange({ price })}
            onCurrencyChange={(priceCurrency) => onChange({ priceCurrency })}
          />
        </FormSection>

        <FormSection id="mileage" label="" bare hideErrorMessage>
          <MileageUnitField
            mileageKm={form.mileage}
            unit={form.mileageUnit}
            error={err('mileage')}
            onMileageKmChange={(mileage) => onChange({ mileage })}
            onUnitChange={(mileageUnit) => onChange({ mileageUnit })}
          />
        </FormSection>
        {priceAssessment?.outlier ? (
          <div className="sm:col-span-2">
            <PriceOutlierWarning assessment={priceAssessment} />
          </div>
        ) : null}
      </div>

      {/* By-order cars are not in a city yet — buyers read "Xaricdən gətirilir", as on the source. */}
      {form.availableByOrder ? null : (
        <FormSection id="location" label={t('car.location')} error={err('location')} hideErrorMessage>
          <CityGridPicker
            value={form.location}
            onChange={(location) => onChange({ location })}
            error={err('location')}
          />
        </FormSection>
      )}

      <ListingBadgePicker
        title={t('car.listingBadges')}
        value={{
          isOfficial: form.isOfficial,
          hasShowroom: form.hasShowroom,
          vinVerified: false,
          availableByOrder: form.availableByOrder,
          barterPossible: form.barterPossible,
          creditAvailable: form.creditAvailable,
        }}
        onChange={(patch) => {
          const { creditRate: _rate, vinVerified: _ignored, ...rest } = patch;
          onChange({
            ...rest,
            vinVerified: false,
          });
        }}
        getLabel={(key) => badgeLabel(key, t)}
        hiddenKeys={
          orderListingEligible ? ['vinVerified'] : ['availableByOrder', 'vinVerified']
        }
        lockedKeys={orderLockReason ? { availableByOrder: orderLockReason } : undefined}
      />
      {form.availableByOrder && errors.includes('orderSpecs') && missingOrderFields ? (
        <p className="text-xs text-red-600">{t('listing.validation.orderSpecs', { fields: missingOrderFields })}</p>
      ) : null}
      <ListingOrderCostsField form={form} errors={errors} onChange={onChange} />
    </FormGroup>
  );
}
