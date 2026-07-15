'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { CheckIcon, ImageIcon, VideoIcon, XIcon } from '../icons';

export interface PhotoAngleGuideItem {
  id: string;
  label: string;
  required?: boolean;
}

export interface ListingMediaGuideLabels {
  photoTitle: string;
  photoSubtitle: string;
  photoMinRequired: string;
  angleRequired: string;
  angleRecommended: string;
  photoRulesTitle: string;
  photoRule1: string;
  photoRule2: string;
  photoRule3: string;
  photoRule4: string;
  photoDont1: string;
  photoDont2: string;
  photoFormats: string;
  videoTitle: string;
  videoOptional: string;
  videoSubtitle: string;
  videoTip1: string;
  videoTip2: string;
  videoTip3: string;
  videoTip4: string;
  videoFormats: string;
}

interface Props {
  labels: ListingMediaGuideLabels;
  photoAngles: PhotoAngleGuideItem[];
  className?: string;
}

export function CarAngleArt({ angleId, className }: { angleId: string; className?: string }) {
  const common = cn('h-10 w-full', className ?? 'text-gray-400');

  if (angleId === 'front') {
    return (
      <svg viewBox="0 0 80 40" className={common} aria-hidden>
        <rect x="14" y="14" width="52" height="18" rx="6" fill="currentColor" opacity="0.15" />
        <rect x="22" y="10" width="36" height="10" rx="4" fill="currentColor" opacity="0.35" />
        <circle cx="22" cy="32" r="5" fill="currentColor" opacity="0.5" />
        <circle cx="58" cy="32" r="5" fill="currentColor" opacity="0.5" />
        <rect x="30" y="14" width="8" height="6" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="42" y="14" width="8" height="6" rx="1" fill="currentColor" opacity="0.55" />
      </svg>
    );
  }

  if (angleId === 'rear') {
    return (
      <svg viewBox="0 0 80 40" className={common} aria-hidden>
        <rect x="14" y="14" width="52" height="18" rx="6" fill="currentColor" opacity="0.15" />
        <rect x="22" y="20" width="36" height="10" rx="4" fill="currentColor" opacity="0.35" />
        <circle cx="22" cy="32" r="5" fill="currentColor" opacity="0.5" />
        <circle cx="58" cy="32" r="5" fill="currentColor" opacity="0.5" />
        <rect x="34" y="16" width="12" height="4" rx="1" fill="currentColor" opacity="0.55" />
      </svg>
    );
  }

  if (angleId === 'interior') {
    return (
      <svg viewBox="0 0 80 40" className={common} aria-hidden>
        <rect x="10" y="8" width="60" height="26" rx="5" fill="currentColor" opacity="0.12" />
        <circle cx="40" cy="22" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.55" />
        <circle cx="40" cy="22" r="3" fill="currentColor" opacity="0.55" />
        <rect x="14" y="12" width="16" height="8" rx="2" fill="currentColor" opacity="0.25" />
        <rect x="50" y="12" width="16" height="8" rx="2" fill="currentColor" opacity="0.25" />
        <rect x="24" y="30" width="32" height="3" rx="1" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }

  if (angleId === 'left' || angleId === 'right') {
    return (
      <svg viewBox="0 0 80 40" className={common} aria-hidden>
        <rect x="18" y="16" width="44" height="14" rx="5" fill="currentColor" opacity="0.2" />
        <rect x="26" y="10" width="28" height="10" rx="4" fill="currentColor" opacity="0.35" />
        <circle cx="24" cy="30" r="5" fill="currentColor" opacity="0.5" />
        <circle cx="56" cy="30" r="5" fill="currentColor" opacity="0.5" />
      </svg>
    );
  }

  if (angleId === 'rearSeats') {
    return (
      <svg viewBox="0 0 80 40" className={common} aria-hidden>
        <rect x="12" y="10" width="56" height="22" rx="5" fill="currentColor" opacity="0.15" />
        <rect x="18" y="14" width="18" height="12" rx="2" fill="currentColor" opacity="0.4" />
        <rect x="44" y="14" width="18" height="12" rx="2" fill="currentColor" opacity="0.4" />
        <rect x="30" y="26" width="20" height="4" rx="1" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 40" className={common} aria-hidden>
      <rect x="20" y="14" width="40" height="14" rx="5" fill="currentColor" opacity="0.25" />
    </svg>
  );
}

function GuideRule({
  ok,
  children,
}: {
  ok: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2 text-sm leading-snug">
      <span
        className={cn(
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
          ok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600',
        )}
      >
        {ok ? <CheckIcon size={12} /> : <XIcon size={12} />}
      </span>
      <span className={ok ? 'text-gray-700' : 'text-gray-600'}>{children}</span>
    </li>
  );
}

export function ListingMediaPhotoGuide({
  labels,
  photoAngles,
  className,
}: {
  labels: ListingMediaGuideLabels;
  photoAngles: PhotoAngleGuideItem[];
  className?: string;
}) {
  return (
    <section className={cn('overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50/80 to-white', className)}>
      <div className="border-b border-sky-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
            <ImageIcon size={18} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{labels.photoTitle}</h3>
            <p className="text-xs text-gray-500">{labels.photoSubtitle}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        <p className="rounded-lg bg-sky-100/70 px-3 py-2 text-xs font-medium text-sky-900">
          {labels.photoMinRequired}
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {photoAngles.map((angle) => (
            <div
              key={angle.id}
              className={cn(
                'flex flex-col items-center rounded-xl border bg-white px-2 py-3 text-center',
                angle.required
                  ? 'border-sky-200 ring-1 ring-sky-100'
                  : 'border-gray-100',
              )}
            >
              <CarAngleArt angleId={angle.id} />
              <p className="mt-2 text-xs font-medium text-gray-800">{angle.label}</p>
              <span
                className={cn(
                  'mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                  angle.required
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-gray-100 text-gray-500',
                )}
              >
                {angle.required ? labels.angleRequired : labels.angleRecommended}
              </span>
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              {labels.photoRulesTitle}
            </p>
            <ul className="space-y-2">
              <GuideRule ok>{labels.photoRule1}</GuideRule>
              <GuideRule ok>{labels.photoRule2}</GuideRule>
              <GuideRule ok>{labels.photoRule3}</GuideRule>
              <GuideRule ok>{labels.photoRule4}</GuideRule>
            </ul>
          </div>
          <ul className="space-y-2">
            <GuideRule ok={false}>{labels.photoDont1}</GuideRule>
            <GuideRule ok={false}>{labels.photoDont2}</GuideRule>
          </ul>
        </div>

        <p className="text-xs text-gray-500">{labels.photoFormats}</p>
      </div>
    </section>
  );
}

export function ListingMediaVideoGuide({
  labels,
  className,
}: {
  labels: ListingMediaGuideLabels;
  className?: string;
}) {
  return (
    <section className={cn('overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-b from-violet-50/60 to-white', className)}>
      <div className="border-b border-violet-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
            <VideoIcon size={18} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-900">{labels.videoTitle}</h3>
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">
                {labels.videoOptional}
              </span>
            </div>
            <p className="text-xs text-gray-500">{labels.videoSubtitle}</p>
          </div>
        </div>
      </div>

      <div className="space-y-3 px-4 py-4 sm:px-5">
        <ul className="grid gap-2 sm:grid-cols-2">
          <GuideRule ok>{labels.videoTip1}</GuideRule>
          <GuideRule ok>{labels.videoTip2}</GuideRule>
          <GuideRule ok>{labels.videoTip3}</GuideRule>
          <GuideRule ok>{labels.videoTip4}</GuideRule>
        </ul>
        <p className="text-xs text-gray-500">{labels.videoFormats}</p>
      </div>
    </section>
  );
}

export function ListingMediaGuide({ labels, photoAngles, className }: Props) {
  return (
    <div className={cn('space-y-4', className)}>
      <ListingMediaPhotoGuide labels={labels} photoAngles={photoAngles} />
      <ListingMediaVideoGuide labels={labels} />
    </div>
  );
}
