'use client';

import { useEffect, useState } from 'react';
import type { CustomsDutyEstimate, CustomsDutyRequest } from '@cars/types';
import { apiClient } from '@/shared/libs/api';
import { orderListingMissingFields, type ListingFormState } from './listingFormSchema';

export type CustomsPreviewState =
  | { status: 'off' }
  | { status: 'needsSpecs' }
  | { status: 'needsOrigin' }
  | { status: 'loading' }
  | { status: 'ready'; estimate: CustomsDutyEstimate }
  | { status: 'unavailable' };

type PreviewFields = Pick<
  ListingFormState,
  'availableByOrder' | 'fuelType' | 'engineSize' | 'year' | 'price' | 'priceCurrency'
> &
  Partial<Pick<ListingFormState, 'customsIncluded' | 'customsOrigin'>>;

/**
 * Request body from the wizard's own fields, or null while something required is missing.
 * engineSize is litres in the form (e.g. "1.6"), cc on the wire — same conversion as submit.
 */
export function customsPreviewRequest(form: PreviewFields): CustomsDutyRequest | null {
  // Same gate as the Sifarişlə checkbox, so a by-order listing can always be estimated.
  if (!form.fuelType || orderListingMissingFields(form).length > 0) return null;
  const litres = Number(form.engineSize);
  const engineSize = form.engineSize && Number.isFinite(litres) && litres > 0 ? Math.round(litres * 1000) : null;
  return {
    fuelType: form.fuelType,
    engineSize,
    year: Number(form.year),
    price: Number(form.price),
    priceCurrency: form.priceCurrency,
    origin: form.customsOrigin || null,
  };
}

/**
 * Live estimate while a dealer fills in a by-order listing (same 450 ms debounce as the
 * price assessment above it). Preview only — the figure buyers see is recomputed on the
 * server after the listing is saved, never taken from this call.
 */
export function useCustomsDutyPreview(form: PreviewFields): CustomsPreviewState {
  const [state, setState] = useState<CustomsPreviewState>({ status: 'off' });
  // Only when customs is NOT in the price (2026-11-03) — then buyers see this estimate on top of the
  // delivered price — and once an origin is set, which changes the import duty.
  const active = form.availableByOrder && form.customsIncluded === false;
  const request = active ? customsPreviewRequest(form) : null;
  const requestKey = request ? JSON.stringify(request) : null;
  const needsOrigin = active && !form.customsOrigin;

  useEffect(() => {
    if (!active) {
      setState({ status: 'off' });
      return;
    }
    if (!requestKey) {
      setState({ status: 'needsSpecs' });
      return;
    }
    if (needsOrigin) {
      setState({ status: 'needsOrigin' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    const timeout = window.setTimeout(() => {
      apiClient
        .post<CustomsDutyEstimate>('/customs/preview', JSON.parse(requestKey) as CustomsDutyRequest)
        .then((response) => {
          if (!cancelled) setState({ status: 'ready', estimate: response.data });
        })
        .catch((err: unknown) => {
          // Dealer sees "calculator unavailable"; keep the real cause for debugging.
          console.error('[customs preview] request failed', err);
          if (!cancelled) setState({ status: 'unavailable' });
        });
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [active, requestKey, needsOrigin]);

  return state;
}
