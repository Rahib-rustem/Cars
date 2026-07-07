'use client';

import * as React from 'react';
import { cn } from '../../cn';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CameraIcon,
  ImageIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
  VideoIcon,
  XIcon,
} from '../icons';

export interface ListingMediaGalleryLabels {
  photos: string;
  photoCount: (count: number, max: number) => string;
  video: string;
  videoHint: string;
  uploadPhotos: string;
  uploadVideo: string;
  formats: string;
  videoFormats: string;
  primaryBadge: string;
  setPrimary: string;
  remove: string;
  noPhotos: string;
  noVideo: string;
  maxPhotos: string;
  uploading: string;
  previewPhoto: string;
  previewVideo: string;
}

export interface ListingMediaGalleryProps {
  imageUrls: string[];
  videoUrl: string;
  maxImages?: number;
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
  const [mode, setMode] = React.useState<'photo' | 'video'>(videoUrl ? 'video' : 'photo');

  React.useEffect(() => {
    if (previewIndex >= imageUrls.length) {
      setPreviewIndex(Math.max(0, imageUrls.length - 1));
    }
  }, [imageUrls.length, previewIndex]);

  function removeImage(url: string) {
    const next = imageUrls.filter((u) => u !== url);
    onChange({ imageUrls: next });
  }

  function setPrimary(index: number) {
    if (index <= 0 || index >= imageUrls.length) return;
    const next = [...imageUrls];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    onChange({ imageUrls: next });
    setPreviewIndex(0);
  }

  function moveImage(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= imageUrls.length) return;
    const next = [...imageUrls];
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ imageUrls: next });
    setPreviewIndex(target);
  }

  const activePhoto = imageUrls[previewIndex] ?? imageUrls[0];

  return (
    <div className={cn('space-y-6', className)}>
      {/* Hero preview */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 shadow-sm">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setMode('photo')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                mode === 'photo' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white',
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon size={14} />
                {labels.previewPhoto}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('video')}
              disabled={!videoUrl}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                mode === 'video' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white',
                !videoUrl && 'cursor-not-allowed opacity-40',
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <VideoIcon size={14} />
                {labels.previewVideo}
              </span>
            </button>
          </div>
          <span className="text-xs text-white/50">
            {labels.photoCount(imageUrls.length, maxImages)}
          </span>
        </div>

        <div className="relative aspect-[16/10] bg-gray-900">
          {mode === 'video' && videoUrl ? (
            <video
              key={videoUrl}
              src={videoUrl}
              controls
              playsInline
              className="h-full w-full object-contain"
            />
          ) : activePhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={activePhoto} alt="" className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-white/40">
              <CameraIcon size={48} strokeWidth={1} />
              <p className="text-sm">{labels.noPhotos}</p>
            </div>
          )}
        </div>
      </div>

      {/* Thumbnails */}
      {imageUrls.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">{labels.photos}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {imageUrls.map((url, index) => (
              <div
                key={url}
                className={cn(
                  'group relative shrink-0 overflow-hidden rounded-xl border-2 bg-gray-100',
                  previewIndex === index && mode === 'photo' ? 'border-primary-600' : 'border-transparent',
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setPreviewIndex(index);
                    setMode('photo');
                  }}
                  className="block h-20 w-20"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
                {index === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-primary-600 px-1 py-0.5 text-[9px] font-bold text-white">
                    {labels.primaryBadge}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 flex justify-center gap-0.5 bg-black/50 p-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  {index !== 0 && (
                    <button
                      type="button"
                      title={labels.setPrimary}
                      onClick={() => setPrimary(index)}
                      className="rounded p-1 text-white hover:bg-white/20"
                    >
                      <StarIcon size={12} />
                    </button>
                  )}
                  <button type="button" onClick={() => moveImage(index, -1)} className="rounded p-1 text-white hover:bg-white/20">
                    <ArrowLeftIcon size={12} />
                  </button>
                  <button type="button" onClick={() => moveImage(index, 1)} className="rounded p-1 text-white hover:bg-white/20">
                    <ArrowRightIcon size={12} />
                  </button>
                  <button
                    type="button"
                    title={labels.remove}
                    onClick={() => removeImage(url)}
                    className="rounded p-1 text-red-300 hover:bg-white/20"
                  >
                    <TrashIcon size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload zones */}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">{labels.uploadPhotos}</p>
          <button
            type="button"
            disabled={uploading || imageUrls.length >= maxImages}
            onClick={() => photoInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 py-8 transition-colors hover:border-primary-400 hover:bg-primary-50/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UploadIcon size={24} className="text-gray-400" />
            <span className="text-sm font-medium text-gray-700">{labels.uploadPhotos}</span>
            <span className="text-xs text-gray-400">{labels.formats}</span>
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && onUploadImages(e.target.files)}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">{labels.uploadVideo}</p>
          {videoUrl ? (
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <VideoIcon size={18} className="text-primary-600" />
                {labels.video}
              </div>
              <button
                type="button"
                onClick={() => onChange({ videoUrl: '' })}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200 hover:text-red-600"
              >
                <XIcon size={16} />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={uploading}
                onClick={() => videoInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 py-8 transition-colors hover:border-primary-400 hover:bg-primary-50/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <VideoIcon size={24} className="text-gray-400" />
                <span className="text-sm font-medium text-gray-700">{labels.uploadVideo}</span>
                <span className="text-xs text-gray-400">{labels.videoFormats}</span>
              </button>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/quicktime"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadVideo(e.target.files[0])}
              />
            </>
          )}
          <p className="mt-2 text-xs text-gray-400">{labels.videoHint}</p>
        </div>
      </div>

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
