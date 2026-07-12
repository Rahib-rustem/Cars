'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Alert, PageLoader } from '@/design-system';
import { useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { cn } from '@/design-system';
import { AsyncStatus, CreateListingStep } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { apiClient } from '@/shared/libs/api';
import { dashboardApi } from '../services/dashboardApi';
import { resolveCatalogIds } from '../services/resolveCatalogIds';
import {
  EMPTY_FORM,
  formToRequest,
  validateStep1,
  validateStep2,
  validateStep3,
  type ListingFormState,
} from '../components/create-listing/listingFormSchema';
import { VehicleProgressiveFlow } from '../components/create-listing/VehicleProgressiveFlow';
import { useVehicleCascadeProfile } from '../components/create-listing/useVehicleCascadeProfile';
import { SpecsProgressiveFlow } from '../components/create-listing/SpecsProgressiveFlow';
import { Step3Media } from '../components/create-listing/Step3Media';
import { Step4Review } from '../components/create-listing/Step4Review';
import type { Car } from '@cars/types';

interface Props {
  listingId: number;
  successPath?: string;
}

function carToForm(car: Car): ListingFormState {
  return {
    make: car.make, makeId: '', model: car.model, modelId: '', year: String(car.year),
    condition: car.condition, bodyType: car.bodyType ?? '', bodyTypeId: '',
    generationId: car.generationId ?? '', generationName: '',
    fuelTypeId: '', drivetrainId: '', drivetrain: car.drivetrain ?? '',
    transmissionId: '', modificationId: car.modificationId ?? '',
    marketId: car.marketId ?? '', marketName: '', extras: car.extras ?? [],
    color: car.color,
    price: String(car.price), mileage: String(car.mileage),
    fuelType: car.fuelType, transmission: car.transmission,
    engineSize: car.engineSize ? String(car.engineSize / 1000) : '',
    horsepower: car.horsepower ? String(car.horsepower) : '',
    doors: car.doors ? String(car.doors) : '',
    seats: car.seats ? String(car.seats) : '',
    vin: car.vin ?? '', location: car.location ?? '',
    description: car.description ?? '',
    isOfficial: car.isOfficial, hasShowroom: car.hasShowroom,
    vinVerified: car.vinVerified, availableByOrder: car.availableByOrder,
    creditAvailable: car.creditAvailable, creditRate: car.creditRate ? String(car.creditRate) : '',
    barterPossible: car.barterPossible,
    imageUrls: car.media.filter((m) => m.mediaType === 'IMAGE').map((m) => m.url),
    videoUrl: car.media.find((m) => m.mediaType === 'VIDEO')?.url ?? '',
  };
}

const STEPS = [
  CreateListingStep.VEHICLE,
  CreateListingStep.SPECS,
  CreateListingStep.MEDIA,
  CreateListingStep.REVIEW,
] as const;

export function EditListingView({ listingId, successPath = '/dashboard/listings' }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const toast = useToast();

  const [currentStep, setCurrentStep] = useState<CreateListingStep>(CreateListingStep.VEHICLE);
  const [form, setForm] = useState<ListingFormState | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    apiClient.get<Car>(`/cars/${listingId}`)
      .then(async (r) => {
        const base = carToForm(r.data);
        const ids = await resolveCatalogIds(base.make, base.model);
        setForm(ids ? { ...base, makeId: ids.makeId, modelId: ids.modelId } : base);
      })
      .catch(() => setLoadError(true));
  }, [listingId]);

  const { profile } = useVehicleCascadeProfile(form ?? EMPTY_FORM);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);

  if (loadError) return <Alert variant="error">{t('common.noData')}</Alert>;
  if (!form) return <PageLoader />;

  function patch(update: Partial<ListingFormState>) {
    setForm((f) => f ? { ...f, ...update } : f);
  }

  function goNext() {
    const errors =
      currentStep === CreateListingStep.VEHICLE ? validateStep1(form!, hasCascade) :
      currentStep === CreateListingStep.SPECS ? validateStep2(form!, hasCascade) :
      currentStep === CreateListingStep.MEDIA ? validateStep3(form!) :
      [];
    if (errors.length) { setFieldErrors(errors); return; }
    setFieldErrors([]);
    setCurrentStep((s) => (s + 1) as CreateListingStep);
  }

  function goBack() {
    setFieldErrors([]);
    setCurrentStep((s) => (s - 1) as CreateListingStep);
  }

  async function handleSubmit() {
    setSubmitStatus(AsyncStatus.LOADING);
    setSubmitError('');
    try {
      await dashboardApi.updateListing(listingId, formToRequest(form!));
      toast.success(t('toast.listing.updated'));
      setSubmitStatus(AsyncStatus.SUCCESS);
      router.push(successPath);
    } catch (err: unknown) {
      setSubmitError(getApiErrorMessage(err, t('common.error'), t));
      setSubmitStatus(AsyncStatus.ERROR);
    }
  }

  const stepLabels = [
    t('car.make'),
    t('car.price'),
    t('action.upload'),
    t('action.approve'),
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">{t('action.edit')} — {form.make} {form.model}</h1>

      <div className="flex items-center gap-0">
        {STEPS.map((step, idx) => {
          const done = currentStep > step;
          const active = currentStep === step;
          return (
            <div key={step} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-1">
                <div className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors',
                  done ? 'bg-primary-600 text-white' : active ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-600' : 'bg-gray-100 text-gray-400',
                )}>
                  {done ? '✓' : step}
                </div>
                <span className={cn('hidden text-xs sm:block', active ? 'font-medium text-primary-700' : 'text-gray-400')}>
                  {stepLabels[idx]}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div className={cn('mx-2 h-0.5 flex-1', done ? 'bg-primary-600' : 'bg-gray-200')} />
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        {currentStep === CreateListingStep.VEHICLE && (
          <VehicleProgressiveFlow form={form} errors={fieldErrors} onChange={patch} />
        )}
        {currentStep === CreateListingStep.SPECS && (
          <SpecsProgressiveFlow form={form} errors={fieldErrors} onChange={patch} />
        )}
        {currentStep === CreateListingStep.MEDIA && (
          <Step3Media
            form={form}
            errors={fieldErrors}
            onChange={patch}
            pendingImages={[]}
            pendingVideo={null}
            onPendingImagesChange={() => {}}
            onPendingVideoChange={() => {}}
          />
        )}
        {currentStep === CreateListingStep.REVIEW && (
          <Step4Review form={form} />
        )}
      </div>

      {submitError && <Alert variant="error">{submitError}</Alert>}

      <div className="flex justify-between gap-4">
        <Button variant="secondary" onClick={goBack} disabled={currentStep === CreateListingStep.VEHICLE}>
          {t('action.back')}
        </Button>
        {currentStep < CreateListingStep.REVIEW ? (
          <Button onClick={goNext}>{t('action.next')} →</Button>
        ) : (
          <Button onClick={handleSubmit} isLoading={submitStatus === AsyncStatus.LOADING}>
            {t('action.save')}
          </Button>
        )}
      </div>
    </div>
  );
}
