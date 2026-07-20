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
  const common = cn('h-11 w-full text-sky-600', className);

  if (angleId === 'front') {
    return (
      <svg viewBox="0 0 96 56" fill="none" className={common} aria-hidden>
        <path
          d="M20 36c0-2 1.5-4 4-5l6-8c1.5-2 4-3.5 6.5-3.5h23c2.5 0 5 1.5 6.5 3.5l6 8c2.5 1 4 3 4 5v6c0 2-1.5 3.5-3.5 3.5H23.5C21.5 45.5 20 44 20 42v-6Z"
          fill="currentColor"
          opacity="0.12"
        />
        <path
          d="M28 24.5h40c1.2 0 2.3.7 2.9 1.8l4.2 7.2c.3.5.1 1.2-.4 1.5-.3.2-.7.2-1 .1l-5.2-1.5H27.5l-5.2 1.5c-.5.1-1 0-1.3-.4-.3-.4-.3-1 0-1.4l4.2-7.2c.6-1.1 1.7-1.8 2.9-1.8Z"
          fill="currentColor"
          opacity="0.22"
        />
        <path
          d="M30 25.5h36l3.5 6.5H26.5L30 25.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <rect x="33" y="27" width="12" height="4.5" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="51" y="27" width="12" height="4.5" rx="1" fill="currentColor" opacity="0.55" />
        <path d="M24 34.5h48" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
        <circle cx="30" cy="40" r="5" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="66" cy="40" r="5" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="30" cy="40" r="2" fill="currentColor" opacity="0.55" />
        <circle cx="66" cy="40" r="2" fill="currentColor" opacity="0.55" />
        <path d="M42 36.5h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
      </svg>
    );
  }

  if (angleId === 'rear') {
    return (
      <svg viewBox="0 0 96 56" fill="none" className={common} aria-hidden>
        <path
          d="M22 30c0-2 1.2-3.5 3-4.2l5-7.3c1.4-2 3.8-3.2 6.3-3.2h24c2.5 0 4.9 1.2 6.3 3.2l5 7.3c1.8.7 3 2.2 3 4.2v8.5c0 1.9-1.5 3.5-3.4 3.5H25.4C23.5 42 22 40.4 22 38.5V30Z"
          fill="currentColor"
          opacity="0.12"
        />
        <path
          d="M30 23h36c1.1 0 2.1.6 2.6 1.6l3.8 7.4H23.6l3.8-7.4c.5-1 1.5-1.6 2.6-1.6Z"
          fill="currentColor"
          opacity="0.2"
        />
        <path
          d="M30 23.5h36l3.5 7H26.5l3.5-7Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <rect x="28" y="26" width="10" height="3.5" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="58" y="26" width="10" height="3.5" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="40" y="27" width="16" height="3" rx="1" fill="currentColor" opacity="0.35" />
        <path d="M24 33h48" stroke="currentColor" strokeWidth="1.4" opacity="0.4" />
        <circle cx="31" cy="39.5" r="5" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="65" cy="39.5" r="5" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="31" cy="39.5" r="2" fill="currentColor" opacity="0.55" />
        <circle cx="65" cy="39.5" r="2" fill="currentColor" opacity="0.55" />
      </svg>
    );
  }

  if (angleId === 'interior') {
    return (
      <svg viewBox="0 0 96 56" fill="none" className={common} aria-hidden>
        <path
          d="M16 18c0-2.2 1.8-4 4-4h56c2.2 0 4 1.8 4 4v22c0 2.2-1.8 4-4 4H20c-2.2 0-4-1.8-4-4V18Z"
          fill="currentColor"
          opacity="0.1"
        />
        <path
          d="M20 16.5h56c1.4 0 2.5 1.1 2.5 2.5v6.5H17.5V19c0-1.4 1.1-2.5 2.5-2.5Z"
          fill="currentColor"
          opacity="0.18"
        />
        <rect x="22" y="19" width="18" height="5" rx="1.5" fill="currentColor" opacity="0.35" />
        <rect x="56" y="19" width="18" height="5" rx="1.5" fill="currentColor" opacity="0.35" />
        <circle cx="48" cy="33" r="9" stroke="currentColor" strokeWidth="2" opacity="0.75" />
        <circle cx="48" cy="33" r="5.5" stroke="currentColor" strokeWidth="1.4" opacity="0.4" />
        <circle cx="48" cy="33" r="2" fill="currentColor" opacity="0.7" />
        <path d="M48 24v3.5M48 38.5V42M39 33h3.5M53.5 33H57" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
        <path d="M24 42h48" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.35" />
        <rect x="28" y="36" width="10" height="4" rx="1" fill="currentColor" opacity="0.25" />
        <rect x="58" y="36" width="10" height="4" rx="1" fill="currentColor" opacity="0.25" />
      </svg>
    );
  }

  if (angleId === 'left' || angleId === 'right') {
    return (
      <svg viewBox="0 0 96 56" fill="none" className={common} aria-hidden>
        <path
          d="M18 34c1-6 6-10 12-12l8-6c2-1.5 4.5-2.2 7-2.2h20c3 0 5.5 1.2 7.5 3.2l6 6.5c4 1.5 7.5 5 8.5 10.5v5c0 2-1.5 3.5-3.5 3.5H21.5C19.5 42.5 18 41 18 39v-5Z"
          fill="currentColor"
          opacity="0.14"
        />
        <path
          d="M28 18.5h28c2 0 3.8.9 5 2.4l5 6.1H24l4-6.5c1.1-1.4 2.8-2 5-2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          opacity="0.8"
        />
        <circle cx="30" cy="38" r="5" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="68" cy="38" r="5" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }

  if (angleId === 'rearSeats') {
    return (
      <svg viewBox="0 0 96 56" fill="none" className={common} aria-hidden>
        <rect x="14" y="14" width="68" height="28" rx="6" fill="currentColor" opacity="0.1" />
        <rect x="20" y="18" width="22" height="14" rx="3" fill="currentColor" opacity="0.35" />
        <rect x="54" y="18" width="22" height="14" rx="3" fill="currentColor" opacity="0.35" />
        <rect x="36" y="34" width="24" height="4" rx="1.5" fill="currentColor" opacity="0.4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 96 56" fill="none" className={common} aria-hidden>
      <rect x="24" y="18" width="48" height="20" rx="6" fill="currentColor" opacity="0.25" />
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
