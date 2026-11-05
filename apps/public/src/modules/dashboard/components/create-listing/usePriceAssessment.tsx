'use client';

import { useEffect, useState } from 'react';
import { Alert } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';
import { useAuth } from '@/shared/contexts/AuthContext';
import { formatPrice } from '@cars/shared';
import { deriveConditionFromMileage } from './listingFormSchema';
import type { ListingFormState } from './listingFormSchema';

export interface PriceAssessment {
  available: boolean;
  outlier: boolean;
  lowerBound: number | null;
  upperBound: number | null;
  currency: 'AZN' | 'USD' | 'EUR' | null;
}

export const PRICE_ASSESSMENT_DEBOUNCE_MS = 450;

/**
 * Advisory price check against comparable listings (POST /cars/price-assessment) — the same
 * request, debounce and inputs for the create and the edit form, so both warn alike (before
 * 2026-10-24 only the edit form did). Never blocks: on any error there is simply no warning.
 * Signed-in only: the endpoint needs a session, and a guest filling the create form must never
 * be sent to /login by it (MEDIA-X-001 — the 401 → failed refresh → redirect lost the form).
 */
export function usePriceAssessment(form: ListingFormState): PriceAssessment | null {
  const [assessment, setAssessment] = useState<PriceAssessment | null>(null);
  const { isSessionReady } = useAuth();

  useEffect(() => {
    if (!isSessionReady) {
      setAssessment(null);
      return;
    }
    const price = Number(form.price);
    const year = Number(form.year);
    if (!form.make || !form.model || !Number.isFinite(price) || price <= 0 || !Number.isInteger(year)) {
      setAssessment(null);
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
        .then((response) => setAssessment(response.data))
        .catch(() => setAssessment(null));
    }, PRICE_ASSESSMENT_DEBOUNCE_MS);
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
    isSessionReady,
  ]);

  return assessment;
}

/** "The price is outside the {min}–{max} range for similar listings…" — only for a real outlier. */
export function PriceOutlierWarning({ assessment }: { assessment: PriceAssessment | null }) {
  const { t } = useI18n();
  if (
    !assessment?.available
    || !assessment.outlier
    || assessment.lowerBound == null
    || assessment.upperBound == null
    || !assessment.currency
  ) {
    return null;
  }
  return (
    <Alert variant="warning">
      {t('listing.price.outlierWarning', {
        min: formatPrice(assessment.lowerBound, assessment.currency),
        max: formatPrice(assessment.upperBound, assessment.currency),
      })}
    </Alert>
  );
}
