'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { PhotoUploadSlots, type PhotoUploadSlotsLabels } from './PhotoUploadSlots';
import { VideoUploadSlot, type VideoUploadSlotLabels } from './VideoUploadSlot';
import {
  MediaPreviewLightbox,
  type MediaPreviewLightboxLabels,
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
  uploadProgress?: string;
  error?: string;
  labels: ListingMediaGalleryLabels;
  onChange: (patch: { imageUrls?: string[]; videoUrl?: string }) => void;
  onUploadImages: (files: FileList | File[]) => void;
  onUploadVideo: (file: File) => void;
  className?: string;
}

export function ListingMediaGallery({
  imageUrls,
  videoUrl,
  maxImages = 20,
  minImages = 3,
  uploading,
  uploadProgress,
  error,
  labels,
  onChange,
  onUploadImages,
  onUploadVideo,
  className,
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
    <div className={cn('space-y-8', className)}>
      <PhotoUploadSlots
        imageUrls={imageUrls}
        maxImages={maxImages}
        minImages={minImages}
        uploading={uploading}
        labels={labels.photoSlots}
        guideAngles={labels.photoAngles}
        onUploadClick={() => photoInputRef.current?.click()}
        onRemove={removeImage}
        onSetPrimary={setPrimary}
        onPreview={openPhotoPreview}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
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
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) onUploadVideo(e.target.files[0]);
          e.target.value = '';
        }}
      />

      {uploading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
          {uploadProgress ?? labels.uploading}
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <MediaPreviewLightbox
        open={lightboxOpen && lightboxItems.length > 0}
        items={lightboxItems}
        index={Math.min(lightboxIndex, Math.max(0, lightboxItems.length - 1))}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxOpen(false)}
        labels={labels.lightbox}
      />
    </div>
  );
}
