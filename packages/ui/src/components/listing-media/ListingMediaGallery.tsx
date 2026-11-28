'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { PhotoUploadSlots, type PhotoUploadSlotsLabels } from './PhotoUploadSlots';
import { VideoUploadSlot, type VideoUploadSlotLabels } from './VideoUploadSlot';
import {
  MediaPreviewLightbox,
  type MediaPreviewLightboxLabels,
  type VideoTrimRange,
} from './MediaPreviewLightbox';
import type { PhotoAngleGuideItem } from './ListingMediaGuide';

export interface ListingMediaGalleryLabels {
  photos: string;
  photoCount: (count: number, max: number) => string;
  video: string;
  videoHint: string;
  videoUploaded: string;
  uploadPhotos: string;
  uploadVideo: string;
  formats: string;
  videoFormats: string;
  primaryBadge: string;
  primaryHint: string;
  reorderHint: string;
  addMore: string;
  setPrimary: string;
  remove: string;
  noPhotos: string;
  noVideo: string;
  maxPhotos: string;
  uploading: string;
  previewPhoto: string;
  previewVideo: string;
  photoSlots: PhotoUploadSlotsLabels;
  videoSlot: VideoUploadSlotLabels;
  photoAngles: PhotoAngleGuideItem[];
  lightbox: MediaPreviewLightboxLabels;
}

export interface ListingMediaGalleryProps {
  imageUrls: string[];
  videoUrl: string;
  maxImages?: number;
  minImages?: number;
  uploading?: boolean;
  /** Blob/remote URLs that are mid-upload — per-tile spinner. */
  uploadingUrls?: string[];
  uploadProgress?: string;
  error?: string;
  labels: ListingMediaGalleryLabels;
  onChange: (patch: { imageUrls?: string[]; videoUrl?: string }) => void;
  onUploadImages: (files: FileList | File[]) => void;
  onUploadVideo: (file: File) => void;
  className?: string;
  /** Set when videoUrl's file hasn't actually been trimmed server-side yet (e.g. a guest's
   * pending upload, deferred until publish) — constrains the lightbox preview to [start, end]
   * instead of playing the full untrimmed source. Omit once the file itself is really trimmed. */
  videoTrimRange?: VideoTrimRange | null;
}

export function ListingMediaGallery({
  imageUrls,
  videoUrl,
  maxImages = 25,
  minImages = 3,
  uploading,
  uploadingUrls = [],
  uploadProgress,
  error,
  labels,
  onChange,
  onUploadImages,
  onUploadVideo,
  className,
  videoTrimRange,
}: ListingMediaGalleryProps) {
  const photoInputRef = React.useRef<HTMLInputElement>(null);
  const videoInputRef = React.useRef<HTMLInputElement>(null);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState(0);

  const lightboxItems = React.useMemo(
    () => [
      ...imageUrls.map((url) => ({ type: 'image' as const, url })),
      ...(videoUrl ? [{ type: 'video' as const, url: videoUrl }] : []),
    ],
    [imageUrls, videoUrl],
  );

  function removeImage(url: string) {
    onChange({ imageUrls: imageUrls.filter((u) => u !== url) });
  }

  function setPrimary(index: number) {
    if (index <= 0 || index >= imageUrls.length) return;
    const next = [...imageUrls];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    onChange({ imageUrls: next });
  }

  function openPhotoPreview(index: number) {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }

  function openVideoPreview() {
    setLightboxIndex(imageUrls.length);
    setLightboxOpen(true);
  }

  return (
    // relative: keeps the sr-only file inputs (position: absolute) inside the gallery — without it they
    // land at the page root and stretch a fixed-height shell (admin) far past the screen
    <div className={cn('relative space-y-8', className)}>
      <PhotoUploadSlots
        imageUrls={imageUrls}
        maxImages={maxImages}
        minImages={minImages}
        uploadingUrls={uploadingUrls}
        labels={labels.photoSlots}
        guideAngles={labels.photoAngles}
        onUploadClick={() => photoInputRef.current?.click()}
        onFilesDropped={(files) => onUploadImages(files)}
        onRemove={removeImage}
        onReorder={(next) => onChange({ imageUrls: next })}
        onSetPrimary={setPrimary}
        onPreview={openPhotoPreview}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          if (e.target.files) onUploadImages(e.target.files);
          e.target.value = '';
        }}
      />

      <VideoUploadSlot
        videoUrl={videoUrl}
        uploading={uploading}
        labels={labels.videoSlot}
        onUploadClick={() => videoInputRef.current?.click()}
        onRemove={() => onChange({ videoUrl: '' })}
        onPreview={videoUrl ? openVideoPreview : undefined}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/quicktime"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          if (e.target.files?.[0]) onUploadVideo(e.target.files[0]);
          e.target.value = '';
        }}
      />

      {uploading && uploadingUrls.length === 0 && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
          {uploadProgress ?? labels.uploading}
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <MediaPreviewLightbox
        open={lightboxOpen && lightboxItems.length > 0}
        items={lightboxItems}
        index={Math.min(lightboxIndex, Math.max(0, lightboxItems.length - 1))}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxOpen(false)}
        labels={labels.lightbox}
        videoTrimRange={videoTrimRange}
      />
    </div>
  );
}
