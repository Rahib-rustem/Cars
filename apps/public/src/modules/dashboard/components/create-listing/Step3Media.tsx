'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Alert } from '@/design-system';
import { UploadIcon, XIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient, getAuthToken } from '@/shared/libs/api';
import type { ListingFormState } from './listingFormSchema';

interface Props {
  form:     ListingFormState;
  onChange: (patch: Partial<ListingFormState>) => void;
}

interface PresignedResponse {
  uploadUrl: string;
  publicUrl: string;
}

export function Step3Media({ form, onChange }: Props) {
  const { t }        = useI18n();
  const inputRef     = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function handleFiles(files: FileList) {
    if (form.imageUrls.length + files.length > 20) {
      setUploadError(t('listing.media.maxPhotos'));
      return;
    }
    setUploading(true);
    setUploadError('');
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const { data } = await apiClient.post<PresignedResponse>('/media/presign', {
          filename:    file.name,
          contentType: file.type,
          mediaType:   'IMAGE',
        });

        const headers: Record<string, string> = { 'Content-Type': file.type };
        if (data.uploadUrl.includes('/api/media/local/')) {
          const token = getAuthToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }

        await fetch(data.uploadUrl, { method: 'PUT', body: file, headers });
        uploaded.push(data.publicUrl);
      }
      onChange({ imageUrls: [...form.imageUrls, ...uploaded] });
    } catch {
      setUploadError(t('common.error'));
    } finally {
      setUploading(false);
    }
  }

  function removeImage(url: string) {
    onChange({ imageUrls: form.imageUrls.filter((u) => u !== url) });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">
          {t('listing.media.photos')}{' '}
          <span className="text-gray-400">
            ({t('listing.media.count', { count: String(form.imageUrls.length) })})
          </span>
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 py-10 transition-colors hover:border-primary-400 hover:bg-primary-50/30"
          disabled={uploading}
        >
          <UploadIcon size={28} className="text-gray-400" />
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">{t('action.upload')}</p>
            <p className="text-xs text-gray-400">{t('listing.media.formats')}</p>
          </div>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
      </div>

      {uploadError && <Alert variant="error">{uploadError}</Alert>}

      {uploading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
          {t('common.loading')}
        </div>
      )}

      {form.imageUrls.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {form.imageUrls.map((url, i) => (
            <div key={url} className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100">
              <Image src={url} alt="" fill className="object-cover" />
              {i === 0 && (
                <span className="absolute left-1 top-1 rounded bg-primary-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {t('listing.media.primaryBadge')}
                </span>
              )}
              <button
                type="button"
                onClick={() => removeImage(url)}
                className="absolute right-1 top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white group-hover:flex"
              >
                <XIcon size={10} />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-400">{t('listing.media.primaryHint')}</p>

      {form.imageUrls.length === 0 && (
        <Alert variant="warning">{t('listing.media.minPhotosWarning')}</Alert>
      )}
    </div>
  );
}
