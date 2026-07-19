'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { VideoIcon, XIcon } from '../icons';

export interface VideoUploadSlotLabels {
  videoTitle: string;
  videoOptional: string;
  videoProhibited: string;
  addVideo: string;
  videoLimits: string;
  videoUploaded: string;
  remove: string;
  openFullscreen: string;
}

interface Props {
  videoUrl: string;
  uploading?: boolean;
  labels: VideoUploadSlotLabels;
  onUploadClick: () => void;
  onRemove: () => void;
  onPreview?: () => void;
  className?: string;
}

const SLOT_SIZE = 'h-[108px] w-[108px]';

export function VideoUploadSlot({
  videoUrl,
  uploading,
  labels,
  onUploadClick,
  onRemove,
  onPreview,
  className,
}: Props) {
  return (
    <section className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-bold text-gray-900">{labels.videoTitle}</h3>
        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">
          {labels.videoOptional}
        </span>
      </div>

      <div className="rounded-xl bg-[#f0f2f8] px-3 py-2.5 text-sm text-gray-700">
        {labels.videoProhibited}
      </div>

      <div className="flex flex-wrap gap-2.5">
        {videoUrl ? (
          <div className={cn(SLOT_SIZE, 'group relative shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-900')}>
            <button
              type="button"
              onClick={onPreview}
              aria-label={labels.openFullscreen}
              className="absolute inset-0 z-0"
            >
              <video src={videoUrl} className="h-full w-full object-cover" muted playsInline preload="metadata" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <VideoIcon size={24} className="text-white" />
              </div>
            </button>
            <button
              type="button"
              title={labels.remove}
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className="absolute right-1.5 top-1.5 z-[1] rounded bg-black/60 p-1 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
            >
              <XIcon size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={onUploadClick}
            className={cn(
              SLOT_SIZE,
              'flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-violet-400 bg-white transition-colors hover:border-violet-500 hover:bg-violet-50/30 disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            <VideoIcon size={28} className="text-violet-500" strokeWidth={1.5} />
            <span className="px-1 text-center text-xs font-medium leading-tight text-violet-600">
              {labels.addVideo}
            </span>
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600">{labels.videoLimits}</p>
    </section>
  );
}
