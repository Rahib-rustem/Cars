'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Alert } from '@/design-system';
import { useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { cn } from '@/design-system';
import { AsyncStatus, CreateListingStep } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import {
  EMPTY_FORM,
  formToRequest,
  validateStep1,
  validateStep2,
  type ListingFormState,
} from '../components/create-listing/listingFormSchema';
import { Step1Vehicle }  from '../components/create-listing/Step1Vehicle';
import { Step2Specs }    from '../components/create-listing/Step2Specs';
import { Step3Media }    from '../components/create-listing/Step3Media';
import { Step4Review }   from '../components/create-listing/Step4Review';

const STEP_LABELS = [
  { step: CreateListingStep.VEHICLE, labelKey: 'car.make' as const },
  { step: CreateListingStep.SPECS,   labelKey: 'car.price' as const },
  { step: CreateListingStep.MEDIA,   labelKey: 'action.upload' as const },
  { step: CreateListingStep.REVIEW,  labelKey: 'action.approve' as const },
];

export function CreateListingView() {
  const router  = useRouter();
  const { t }   = useI18n();
  const toast   = useToast();

  const [currentStep, setCurrentStep] = useState<CreateListingStep>(CreateListingStep.VEHICLE);
  const [form, setForm]               = useState<ListingFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');

  function patch(update: Partial<ListingFormState>) {
    setForm((f) => ({ ...f, ...update }));
  }

  function goNext() {
    const errors =
      currentStep === CreateListingStep.VEHICLE ? validateStep1(form) :
      currentStep === CreateListingStep.SPECS   ? validateStep2(form) :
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
      await dashboardApi.createListing(formToRequest(form));
      toast.success(t('toast.listing.created'));
      setSubmitStatus(AsyncStatus.SUCCESS);
      router.push('/dashboard/listings');
    } catch {
      setSubmitError(t('common.error'));
      setSubmitStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">{t('nav.post')}</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-0">
        {STEP_LABELS.map(({ step, labelKey }, idx) => {
          const done    = currentStep > step;
          const active  = currentStep === step;
          return (
            <div key={step} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors',
                    done   ? 'bg-primary-600 text-white' :
                    active ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-600' :
                             'bg-gray-100 text-gray-400'
                  )}
                >
                  {done ? '✓' : step}
                </div>
                <span className={cn('hidden text-xs sm:block', active ? 'font-medium text-primary-700' : 'text-gray-400')}>
                  {t(labelKey)}
                </span>
              </div>
              {idx < STEP_LABELS.length - 1 && (
                <div className={cn('h-0.5 flex-1 mx-2', done ? 'bg-primary-600' : 'bg-gray-200')} />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        {currentStep === CreateListingStep.VEHICLE && (
          <Step1Vehicle form={form} errors={fieldErrors} onChange={patch} />
        )}
        {currentStep === CreateListingStep.SPECS && (
          <Step2Specs form={form} errors={fieldErrors} onChange={patch} />
        )}
        {currentStep === CreateListingStep.MEDIA && (
          <Step3Media form={form} onChange={patch} />
        )}
        {currentStep === CreateListingStep.REVIEW && (
          <Step4Review form={form} />
        )}
      </div>

      {submitError && <Alert variant="error">{submitError}</Alert>}

      {/* Navigation */}
      <div className="flex justify-between gap-4">
        <Button
          variant="secondary"
          onClick={goBack}
          disabled={currentStep === CreateListingStep.VEHICLE || submitStatus === AsyncStatus.LOADING}
        >
          {t('action.back')}
        </Button>

        {currentStep < CreateListingStep.REVIEW ? (
          <Button onClick={goNext}>
            Növbəti →
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            isLoading={submitStatus === AsyncStatus.LOADING}
          >
            Elan yayımla
          </Button>
        )}
      </div>
    </div>
  );
}
