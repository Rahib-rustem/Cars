'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { ImageIcon, VideoIcon } from '../icons';
import { PhotoUploadSlots, type PhotoUploadSlotsLabels } from './PhotoUploadSlots';
import { VideoUploadSlot, type VideoUploadSlotLabels } from './VideoUploadSlot';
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
  const [previewIndex, setPreviewIndex] = React.useState(0);

  React.useEffect(() => {
    if (previewIndex >= imageUrls.length) {
      setPreviewIndex(Math.max(0, imageUrls.length - 1));
    }
  }, [imageUrls.length, previewIndex]);

  function removeImage(url: string) {
    onChange({ imageUrls: imageUrls.filter((u) => u !== url) });
  }

  function setPrimary(index: number) {
    if (index <= 0 || index >= imageUrls.length) return;
    const next = [...imageUrls];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    onChange({ imageUrls: next });
    setPreviewIndex(0);
  }

  const activePhoto = imageUrls[previewIndex] ?? imageUrls[0];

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

      {imageUrls.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 shadow-sm">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
              <ImageIcon size={14} />
              {labels.previewPhoto}
            </span>
            <span className="text-xs text-white/50">
              {labels.photoCount(imageUrls.length, maxImages)}
            </span>
          </div>
          <div className="relative aspect-[16/10] bg-gray-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activePhoto} alt="" className="h-full w-full object-contain" />
          </div>
          {imageUrls.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 p-2">
              {imageUrls.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setPreviewIndex(index)}
                  className={cn(
                    'h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2',
                    previewIndex === index ? 'border-primary-500' : 'border-transparent opacity-70',
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <p className="border-t border-white/10 px-4 py-2 text-xs text-white/40">{labels.reorderHint}</p>
        </div>
      )}

      <VideoUploadSlot
        videoUrl={videoUrl}
        uploading={uploading}
        labels={labels.videoSlot}
        onUploadClick={() => videoInputRef.current?.click()}
        onRemove={() => onChange({ videoUrl: '' })}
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

      {videoUrl && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 shadow-sm">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2 text-xs font-medium text-white/80">
            <VideoIcon size={14} />
            {labels.previewVideo}
          </div>
          <div className="aspect-video bg-gray-900">
            <video src={videoUrl} controls playsInline className="h-full w-full object-contain" />
          </div>
        </div>
      )}

      {uploading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
          {uploadProgress ?? labels.uploading}
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}
