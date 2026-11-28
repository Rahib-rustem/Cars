'use client';

import { Button } from '@cars/ui';
import { cn } from '@cars/ui';
import { CheckIcon } from '@cars/ui/icons';
import { useListingFormI18n } from '../env/ListingFormEnv';

export type CreateProgressId = 'vehicle' | 'media' | 'price' | 'contact' | 'publish';

export interface CreateProgressStep {
  id: CreateProgressId;
  done: boolean;
}

interface Props {
  steps: CreateProgressStep[];
  onStepClick?: (id: CreateProgressId) => void;
}

const SECTION_IDS: Record<CreateProgressId, string> = {
  vehicle: 'listing-progress-vehicle',
  media: 'listing-section-photos',
  price: 'listing-section-price',
  contact: 'listing-section-contact',
  publish: 'listing-section-publish',
};

export function scrollToCreateSection(id: CreateProgressId) {
  const el = document.getElementById(SECTION_IDS[id]);
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function CreateListingProgress({ steps, onStepClick }: Props) {
  const { t } = useListingFormI18n();
  const currentIndex = steps.findIndex((s) => !s.done);
  const activeIndex = currentIndex === -1 ? steps.length - 1 : currentIndex;
  const doneCount = steps.filter((s) => s.done).length;

  const labels: Record<CreateProgressId, string> = {
    vehicle: t('listing.create.progress.vehicle'),
    media: t('listing.create.progress.media'),
    price: t('listing.create.progress.price'),
    contact: t('listing.create.progress.contact'),
    publish: t('listing.create.progress.publish'),
  };

  return (
    // data-listing-progress: scrollToSection measures it; --listing-form-sticky-top lets a padded
    // scroll container (admin <main>) pull the bar flush to its top edge instead of leaving a gap
    <div
      data-listing-progress
      className="sticky top-[var(--listing-form-sticky-top,0px)] z-30 -mx-1 border-b border-gray-200/80 bg-white/95 px-1 py-3 backdrop-blur-sm supports-[backdrop-filter]:bg-white/90">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-gray-600">
          {t('listing.create.progress.label', {
            done: String(doneCount),
            total: String(steps.length),
          })}
        </p>
        {doneCount === steps.length && (
          <p className="text-xs font-medium text-emerald-700">{t('listing.create.readyToPublish')}</p>
        )}
      </div>
      <ol className="flex items-center gap-1 sm:gap-1.5">
        {steps.map((step, index) => {
          const isCurrent = index === activeIndex;
          const isDone = step.done;
          return (
            <li key={step.id} className="min-w-0 flex-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onStepClick?.(step.id);
                  scrollToCreateSection(step.id);
                }}
                className={cn(
                  'h-auto w-full flex-col gap-1 rounded-xl px-1 py-2 sm:flex-row sm:justify-start sm:gap-2 sm:px-2.5',
                  isDone && 'bg-emerald-50 text-emerald-800 hover:bg-emerald-50',
                  isCurrent && !isDone && 'bg-primary-50 text-primary-800 hover:bg-primary-50',
                  !isDone && !isCurrent && 'text-gray-500 hover:bg-gray-50',
                )}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                    isDone && 'bg-emerald-600 text-white',
                    isCurrent && !isDone && 'bg-primary-600 text-white',
                    !isDone && !isCurrent && 'bg-gray-200 text-gray-600',
                  )}
                >
                  {isDone ? <CheckIcon size={14} /> : index + 1}
                </span>
                <span className="truncate text-[10px] font-medium sm:text-xs">{labels[step.id]}</span>
              </Button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
