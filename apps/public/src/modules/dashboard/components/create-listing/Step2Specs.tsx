'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Input, CitySelect, SpecFieldsSkeleton } from '@/design-system';
import type { VehicleMeta } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import type { ListingFormState } from './listingFormSchema';
import { PUBLIC_AI_FEATURES_ENABLED } from '@cars/shared/product';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { CascadeSpecFields } from './CascadeSpecFields';
import { EngineSpecCascade } from './EngineSpecCascade';
import { useOrderListingEligible } from '@/modules/dashboard/hooks/useOrderListingEligible';
import { useDealerBusinessType } from '@/modules/dashboard/hooks/useDealerBusinessType';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';
import { PriceCurrencyField } from './PriceCurrencyField';
import { MileageUnitField } from './MileageUnitField';
import { VehicleConditionFields } from './VehicleConditionFields';
import { ListingContactFields } from './ListingContactFields';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { formatPrice } from '@cars/shared';
import { deriveConditionFromMileage } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  meta?: VehicleMeta | null;
  /** Hide AI price/spec suggestions (edit page keeps saved values). */
  hideSuggestions?: boolean;
}

interface PriceAssessment {
  available: boolean;
  outlier: boolean;
  lowerBound: number | null;
  upperBound: number | null;
  currency: 'AZN' | 'USD' | 'EUR' | null;
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

export function Step2Specs({ form, errors, onChange, meta = null, hideSuggestions = false }: Props) {
  const { t } = useI18n();
  const { user } = useAuth();
  const orderListingEligible = useOrderListingEligible(form.make);
  const businessType = useDealerBusinessType();
  // An Importer's whole business is order-based — every listing is Sifarişlə, no plain option
  // (unlike a Salon, a genuine per-listing choice). Backend enforces this too — see
  // CarService.effectiveAvailableByOrder.
  const isImporter = businessType === 'IMPORTER';
  const loadCities = useLoadCities();
  const [priceAssessment, setPriceAssessment] = useState<PriceAssessment | null>(null);
  const { profile, loading: profileLoading } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);
  const suggestions = useMemo(
    () =>
      getListingSuggestions({
        make: form.make,
        model: form.model,
        year: form.year,
        condition: form.condition,
      }),
    [form.make, form.model, form.year, form.condition],
  );

  useEffect(() => {
    if (isImporter) {
      if (!form.availableByOrder) onChange({ availableByOrder: true });
      return;
    }
    if (!orderListingEligible && form.availableByOrder) {
      onChange({ availableByOrder: false });
    }
  }, [isImporter, orderListingEligible, form.availableByOrder, onChange]);

  useEffect(() => {
    const price = Number(form.price);
    const year = Number(form.year);
    if (!form.make || !form.model || !Number.isFinite(price) || price <= 0 || !Number.isInteger(year)) {
      setPriceAssessment(null);
      return;
    }

    const timeout = window.setTimeout(() => {
      void apiClient
        .post<PriceAssessment>('/cars/price-assessment', {
          make: form.make,
          model: form.model,
          year,
          condition: deriveConditionFromMileage(form.mileage),
          price,
          priceCurrency: form.priceCurrency,
          location: form.location,
          hasHit: form.hasHit,
          painted: form.painted,
          forParts: form.forParts,
        })
        .then((response) => setPriceAssessment(response.data))
        .catch(() => setPriceAssessment(null));
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [
    form.forParts,
    form.hasHit,
    form.make,
    form.mileage,
    form.model,
    form.painted,
    form.price,
    form.priceCurrency,
    form.location,
    form.year,
  ]);

  return (
    <div className="space-y-6">
      <VehicleConditionFields form={form} errors={errors} onChange={onChange} />

      <div className="grid gap-5 sm:grid-cols-2">
        <PriceCurrencyField
          price={form.price}
          currency={form.priceCurrency}
          error={errors.includes('price') ? t('listing.validation.price') : undefined}
          onPriceChange={(price) => onChange({ price })}
          onCurrencyChange={(priceCurrency) => onChange({ priceCurrency })}
        />
        {priceAssessment?.available
        && priceAssessment.outlier
        && priceAssessment.lowerBound != null
        && priceAssessment.upperBound != null
        && priceAssessment.currency ? (
          <div className="sm:col-span-2">
            <Alert variant="warning">
              {t('listing.price.outlierWarning', {
                min: formatPrice(priceAssessment.lowerBound, priceAssessment.currency),
                max: formatPrice(priceAssessment.upperBound, priceAssessment.currency),
              })}
            </Alert>
          </div>
        ) : null}
        <MileageUnitField
          mileageKm={form.mileage}
          unit={form.mileageUnit}
          error={errors.includes('mileage') ? t('listing.validation.mileage') : undefined}
          onMileageKmChange={(mileage) => onChange({ mileage })}
          onUnitChange={(mileageUnit) => onChange({ mileageUnit })}
        />

        {profileLoading && form.makeId ? (
          <SpecFieldsSkeleton />
        ) : hasCascade && profile ? (
          <CascadeSpecFields
            form={form}
            profile={profile}
            meta={meta}
            errors={errors}
            onChange={onChange}
          />
        ) : (
          <>
            <EngineSpecCascade
              makeId={form.makeId}
              modelId={form.modelId}
              modelName={form.model}
              year={form.year}
              generationId={form.generationId}
              bodyTypeId={form.bodyTypeId}
              bodyType={form.bodyType}
              fuelType={form.fuelType}
              engineSize={form.engineSize}
              horsepower={form.horsepower}
              transmission={form.transmission}
              onChange={onChange}
              fuelError={errors.includes('fuelType') ? t('car.fuel') : undefined}
              transmissionError={errors.includes('transmission') ? t('car.transmission') : undefined}
            />
            <Input
              label={t('car.doors')}
              type="number"
              placeholder={t('listing.placeholder.doors')}
              min={2}
              max={6}
              value={form.doors}
              onChange={(e) => onChange({ doors: e.target.value })}
            />
            <Input
              label={t('car.seats')}
              type="number"
              placeholder={t('listing.placeholder.seats')}
              min={1}
              max={9}
              value={form.seats}
              onChange={(e) => onChange({ seats: e.target.value })}
            />
          </>
        )}

        <div className="sm:col-span-2">
          <CitySelect
            label={t('car.location')}
            value={form.location}
            onChange={(location) => onChange({ location })}
            loadCities={loadCities}
            placeholder={t('admin.dealers.selectCity')}
            searchPlaceholder={t('action.search')}
            emptyMessage={t('listing.filters.suggestEmpty')}
            loadFailedMessage={t('admin.cars.citiesLoadError')}
            error={errors.includes('location') ? t('car.location') : undefined}
          />
        </div>
      </div>

      {/* TEMP: AI suggestions UI paused — restore with PUBLIC_AI_FEATURES_ENABLED */}
      {PUBLIC_AI_FEATURES_ENABLED && !hideSuggestions && (
        <AiSuggestionsPanel
          suggestions={suggestions}
          onApply={(patch) => {
            const updates: Partial<ListingFormState> = {};
            if (patch.priceMin != null && patch.priceMax != null) {
              updates.price = String(Math.round((patch.priceMin + patch.priceMax) / 2));
            }
            if (patch.fuelType) updates.fuelType = patch.fuelType;
            if (patch.transmission) updates.transmission = patch.transmission;
            if (patch.description) updates.description = patch.description;
            onChange(updates);
          }}
        />
      )}

      {isImporter && <Alert variant="info">{t('listing.importer.orderForced')}</Alert>}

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
          isImporter || !orderListingEligible
            ? ['availableByOrder', 'vinVerified']
            : ['vinVerified']
        }
      />

      <ListingContactFields
        form={form}
        errors={errors}
        onChange={onChange}
        verifiedPhone={user?.phone}
        dealerLocked={user?.role === 'DEALER'}
      />
    </div>
  );
}
