'use client';

import * as React from 'react';
import { cn } from '../../cn';
import {
  CheckIcon,
  ImageIcon,
  VideoIcon,
  XIcon,
  CarFrontIcon,
  CarRearIcon,
  CarInteriorIcon,
  CarSideIcon,
  CarRearSeatsIcon,
} from '../icons';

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

const ANGLE_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  front: CarFrontIcon,
  rear: CarRearIcon,
  interior: CarInteriorIcon,
  left: CarSideIcon,
  right: CarSideIcon,
  rearSeats: CarRearSeatsIcon,
};

/** Proprietary listing photo-angle illustrations for empty media slots. */
export function CarAngleArt({ angleId, className }: { angleId: string; className?: string }) {
  const Icon = ANGLE_ICONS[angleId] ?? CarFrontIcon;
  const size = angleId === 'interior' ? 72 : 64;
  return (
    <span className={cn('inline-flex w-full items-center justify-center', className)}>
      <Icon size={size} className="max-h-[58px] max-w-[92%]" />
    </span>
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {photoAngles.map((angle) => (
            <div
              key={angle.id}
              className={cn(
                'flex flex-col items-center rounded-2xl border bg-white px-3 py-4 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
                angle.required
                  ? 'border-gray-200'
                  : 'border-gray-100',
              )}
            >
              <CarAngleArt angleId={angle.id} />
              <p className="mt-2 text-sm font-medium text-gray-700">{angle.label}</p>
              <span
                className={cn(
                  'mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                  angle.required
                    ? 'bg-primary-50 text-primary-700'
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
