'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { CameraIcon, StarIcon, TrashIcon } from '../icons';
import { CarAngleArt, type PhotoAngleGuideItem } from './ListingMediaGuide';

const SLOT_SIZE = 'h-[120px] w-[120px]';

export interface PhotoUploadSlotsLabels {
  photosTitle: string;
  prohibitedLabel: string;
  prohibitedText: string;
  addPhoto: string;
  photoLimits: (min: number, max: number) => string;
  primaryBadge: string;
  remove: string;
  openFullscreen: string;
}

interface Props {
  imageUrls: string[];
  maxImages: number;
  minImages?: number;
  uploading?: boolean;
  labels: PhotoUploadSlotsLabels;
  guideAngles: PhotoAngleGuideItem[];
  onUploadClick: () => void;
  onRemove: (url: string) => void;
  onSetPrimary?: (index: number) => void;
  onPreview?: (index: number) => void;
  className?: string;
}

function GhostSlot({ angle }: { angle: PhotoAngleGuideItem }) {
  return (
    <div
      className={cn(
        SLOT_SIZE,
        'flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-gray-200/90 bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
      )}
    >
      <div className="flex h-[58px] w-full items-center justify-center">
        <CarAngleArt angleId={angle.id} />
      </div>
      <span className="text-center text-[11px] font-medium leading-tight text-gray-600">{angle.label}</span>
    </div>
  );
}

function PhotoSlot({
  url,
  index,
  isPrimary,
  labels,
  onRemove,
  onSetPrimary,
  onPreview,
}: {
  url: string;
  index: number;
  isPrimary: boolean;
  labels: PhotoUploadSlotsLabels;
  onRemove: (url: string) => void;
  onSetPrimary?: (index: number) => void;
  onPreview?: (index: number) => void;
}) {
  return (
    <div className={cn(SLOT_SIZE, 'group relative shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100')}>
      <button
        type="button"
        onClick={() => onPreview?.(index)}
        className="absolute inset-0 z-0"
        aria-label={labels.openFullscreen}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" className="h-full w-full object-cover" />
      </button>
      {isPrimary && (
        <span className="pointer-events-none absolute left-1.5 top-1.5 z-[1] rounded bg-primary-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
          {labels.primaryBadge}
        </span>
      )}
      <div className="absolute inset-0 z-[1] flex items-start justify-end gap-0.5 bg-black/0 p-1 opacity-0 transition-opacity group-hover:bg-black/25 group-hover:opacity-100 pointer-events-none">
        {!isPrimary && onSetPrimary && (
          <button
            type="button"
            title={labels.primaryBadge}
            onClick={(e) => {
              e.stopPropagation();
              onSetPrimary(index);
            }}
            className="pointer-events-auto rounded bg-black/50 p-1 text-white hover:bg-black/70"
          >
            <StarIcon size={12} />
          </button>
        )}
        <button
          type="button"
          title={labels.remove}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(url);
          }}
          className="pointer-events-auto rounded bg-black/50 p-1 text-white hover:bg-red-600"
        >
          <TrashIcon size={12} />
        </button>
      </div>
    </div>
  );
}

export function PhotoUploadSlots({
  imageUrls,
  maxImages,
  minImages = 3,
  uploading,
  labels,
  guideAngles,
  onUploadClick,
  onRemove,
  onSetPrimary,
  onPreview,
  className,
}: Props) {
  const requiredSlots = guideAngles.slice(0, 3);
  const extraImages = imageUrls.slice(requiredSlots.length);
  const canAdd = !uploading && imageUrls.length < maxImages;

  return (
    <section className={cn('space-y-3', className)}>
      <h3 className="text-base font-bold text-gray-900">
        {labels.photosTitle}
        <span className="text-red-500"> *</span>
      </h3>

      <div className="rounded-xl bg-[#f0f2f8] px-3 py-2.5 text-sm text-gray-700">
        <span className="font-semibold text-[#e8537a]">{labels.prohibitedLabel}</span>
        {' '}
        {labels.prohibitedText}
      </div>

      <div className="flex flex-wrap gap-2.5">
        {requiredSlots.map((angle, index) => {
          const url = imageUrls[index];
          if (url) {
            return (
              <PhotoSlot
                key={url}
                url={url}
                index={index}
                isPrimary={index === 0}
                labels={labels}
                onRemove={onRemove}
                onSetPrimary={onSetPrimary}
                onPreview={onPreview}
              />
            );
          }
          return <GhostSlot key={angle.id} angle={angle} />;
        })}

        {extraImages.map((url, offset) => {
          const index = requiredSlots.length + offset;
          return (
            <PhotoSlot
              key={url}
              url={url}
              index={index}
              isPrimary={index === 0}
              labels={labels}
              onRemove={onRemove}
              onSetPrimary={onSetPrimary}
              onPreview={onPreview}
            />
          );
        })}

        {canAdd && (
          <button
            type="button"
            onClick={onUploadClick}
            className={cn(
              SLOT_SIZE,
              'flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-primary-400 bg-white transition-colors hover:border-primary-500 hover:bg-primary-50/30',
            )}
          >
            <CameraIcon size={28} className="text-primary-500" strokeWidth={1.5} />
            <span className="px-1 text-center text-xs font-medium leading-tight text-primary-600">
              {labels.addPhoto}
            </span>
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600">{labels.photoLimits(minImages, maxImages)}</p>
    </section>
  );
}
