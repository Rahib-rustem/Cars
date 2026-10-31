import { useRef, useState } from 'react';
import { LISTING_MEDIA, listingVideoErrorKey, validateListingVideoFile } from '@cars/shared/media';
import { Button, Input } from '@cars/ui/components';
import { t } from '@/shared/utils/t';
import { adminMediaErrorMessage, uploadFileViaPresign } from '@/shared/media/upload';

interface Props {
  value: string;
  onChange: (url: string) => void;
  onError: (message: string) => void;
}

interface Candidate {
  file: File;
  durationSeconds: number;
}

/**
 * The listing's one video, for the admin listing form — the same rules as the site (type, 200 MB,
 * 5–90 s; 90–600 s only with a cut, which the server makes). The site cuts with a drag modal; here
 * the start second is typed and the end follows (at most {@link LISTING_MEDIA.maxVideoSeconds}).
 * Before 2026-10-31 the form had no video at all and an admin edit dropped the owner's video
 * (UPLOAD-INVENTORY INV-015).
 */
export function AdminListingVideoField({ value, onChange, onError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [start, setStart] = useState('0');
  const [busy, setBusy] = useState(false);

  async function pick(file: File | undefined) {
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;
    const check = await validateListingVideoFile(file);
    if (!check.ok && check.error !== 'needsTrim') {
      onError(t(listingVideoErrorKey(check.error ?? 'type')));
      return;
    }
    setStart('0');
    setCandidate({ file, durationSeconds: check.durationSeconds ?? LISTING_MEDIA.maxVideoSeconds });
  }

  const needsTrim = !!candidate && candidate.durationSeconds > LISTING_MEDIA.maxVideoSeconds;
  const lastStart = candidate ? Math.max(0, Math.floor(candidate.durationSeconds - LISTING_MEDIA.minVideoSeconds)) : 0;
  const startSeconds = Math.min(Math.max(0, Number(start) || 0), lastStart);
  const endSeconds = candidate
    ? Math.min(candidate.durationSeconds, startSeconds + LISTING_MEDIA.maxVideoSeconds)
    : 0;

  async function upload() {
    if (!candidate) return;
    setBusy(true);
    try {
      const cut = needsTrim || startSeconds > 0;
      const url = await uploadFileViaPresign(
        candidate.file,
        'VIDEO',
        cut ? { trimStartSeconds: startSeconds, trimEndSeconds: endSeconds } : undefined,
      );
      onChange(url);
      setCandidate(null);
    } catch (err) {
      onError(adminMediaErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-gray-700">{t('listing.media.video')}</p>
      <p className="text-xs text-gray-500">{t('listing.media.videoLimits')}</p>
      {value && !candidate ? (
        <div className="flex items-start gap-3">
          <video src={value} controls preload="metadata" className="h-28 w-48 rounded bg-black object-contain" />
          <Button type="button" variant="secondary" size="sm" onClick={() => onChange('')}>
            {t('action.delete')}
          </Button>
        </div>
      ) : null}
      {candidate ? (
        <div className="space-y-2 rounded border border-gray-200 p-3">
          <p className="text-xs text-gray-600">
            {candidate.file.name} · {Math.round(candidate.durationSeconds)} s
          </p>
          <div className="grid grid-cols-2 gap-2 [&_label]:text-xs [&_input]:h-8 [&_input]:py-1">
            <Input
              label={t('listing.media.trim.start')}
              type="number"
              min={0}
              max={lastStart}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <Input label={t('listing.media.trim.end')} type="number" value={String(Math.round(endSeconds))} readOnly />
          </div>
          <p className="text-xs text-gray-500">
            {t('listing.media.trim.description', { max: String(LISTING_MEDIA.maxVideoSeconds) })}
          </p>
          <div className="flex gap-2">
            <Button type="button" size="sm" isLoading={busy} onClick={upload}>
              {busy ? t('listing.media.trim.processing') : t('listing.media.trim.confirm')}
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => setCandidate(null)}>
              {t('action.cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
          {value ? t('fileUpload.browse') : t('listing.media.video')}
        </Button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={LISTING_MEDIA.videoTypes.join(',')}
        className="hidden"
        data-testid="admin-video-input"
        onChange={(e) => void pick(e.target.files?.[0])}
      />
    </div>
  );
}
