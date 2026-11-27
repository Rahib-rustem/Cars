'use client';

import { useEffect, useRef, useState } from 'react';
import type { VehicleModelProfile, VehicleProfileParams } from '@cars/types';
import type { ListingFormState } from './listingFormSchema';
import { useCatalogApi } from './listingFormApis';

function buildProfileParams(form: ListingFormState, upTo: 'year' | 'generation' | 'body' | 'fuel' | 'gear' | 'transmission') {
  const params: VehicleProfileParams = {
    modelName: form.model,
  };
  if (form.year) params.year = Number(form.year);
  if (upTo === 'year') return params;
  if (form.generationId) params.generationId = form.generationId;
  if (upTo === 'generation') return params;
  if (form.bodyTypeId) params.categoryId = form.bodyTypeId;
  else if (form.bodyType) params.categoryName = form.bodyType;
  if (upTo === 'body') return params;
  if (form.fuelTypeId) params.fuelTypeId = form.fuelTypeId;
  if (upTo === 'fuel') return params;
  if (form.drivetrainId) params.gearId = form.drivetrainId;
  if (upTo === 'gear') return params;
  if (form.transmissionId) params.transmissionId = form.transmissionId;
  return params;
}

export function useVehicleCascadeProfile(form: ListingFormState) {
  const [profile, setProfile] = useState<VehicleModelProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const vehicleCatalogApi = useCatalogApi();
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(() => {
    const currentForm = formRef.current;
    if (!currentForm.makeId || !currentForm.modelId) {
      setProfile(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    vehicleCatalogApi
      .modelProfile(
        currentForm.makeId,
        currentForm.modelId,
        buildProfileParams(currentForm, 'transmission'),
      )
      .then((res) => {
        if (!cancelled) setProfile(res.data);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    vehicleCatalogApi,
    form.makeId,
    form.modelId,
    form.model,
    form.year,
    form.generationId,
    form.bodyType,
    form.bodyTypeId,
    form.fuelTypeId,
    form.drivetrainId,
    form.transmissionId,
  ]);

  return { profile, loading, buildProfileParams };
}
