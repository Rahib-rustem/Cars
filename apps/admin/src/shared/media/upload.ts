import { DealerImageValidationError, contentTypeFromBytes } from '@cars/shared/media';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { t } from '@/shared/utils/t';

interface PresignedResponse {
  uploadUrl: string;
  publicUrl: string;
}

const API_URL = import.meta.env.DEV
  ? '/api'
  : ((import.meta.env.VITE_API_URL as string | undefined) ?? '/api');

function readCsrfToken(): string | null {
  const match = document.cookie
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith('XSRF-TOKEN='));
  if (!match) return null;
  return decodeURIComponent(match.slice('XSRF-TOKEN='.length));
}

function mutatingHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const csrf = readCsrfToken();
  if (csrf) headers['X-XSRF-TOKEN'] = csrf;
  return headers;
}

/**
 * A failed step with the server's own answer kept — {@link data} is the error body
 * ({@code code}, params), so getApiErrorMessage shows the real reason. Before 2026-10-31 every
 * failure became 'presign failed' / 'upload failed' / 'confirm failed' (MEDIA-ADMIN-001).
 */
export class AdminMediaError extends Error {
  constructor(
    public step: 'presign' | 'put' | 'confirm' | 'import',
    public status: number,
    public data: unknown,
  ) {
    const code = data && typeof data === 'object' && 'code' in data ? String((data as { code: unknown }).code) : '';
    super(`${step} failed: HTTP ${status}${code ? ` ${code}` : ''}`);
    this.name = 'AdminMediaError';
  }
}

async function failure(step: AdminMediaError['step'], res: Response): Promise<AdminMediaError> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null; // S3 answers XML / nothing — the status still says what happened
  }
  return new AdminMediaError(step, res.status, data);
}

export interface VideoTrimRange {
  trimStartSeconds: number;
  trimEndSeconds: number;
}

/** presign → PUT → confirm, the same contract as the public site. A long video is cut by the
 * server to {@code trim} (required above LISTING_MEDIA.maxVideoSeconds). */
export async function uploadFileViaPresign(
  file: File,
  mediaType: 'IMAGE' | 'VIDEO' | 'LOGO' | 'COVER' = 'IMAGE',
  trim?: VideoTrimRange,
): Promise<string> {
  // declared from the bytes, not the name — same as the public site and mobile (S4, MEDIA-MOB-032)
  const contentType = await contentTypeFromBytes(file);
  const presignRes = await fetch(`${API_URL}/media/presign`, {
    method: 'POST',
    credentials: 'include',
    headers: mutatingHeaders(),
    body: JSON.stringify({
      filename: file.name,
      contentType,
      mediaType,
      fileSize: file.size,
    }),
  });
  if (!presignRes.ok) throw await failure('presign', presignRes);
  const data = (await presignRes.json()) as PresignedResponse;

  const putHeaders: Record<string, string> = { 'Content-Type': contentType };
  const isLocalApiUpload =
    data.uploadUrl.includes('/api/media/local/') || data.uploadUrl.startsWith('/api/media/local/');
  if (isLocalApiUpload) {
    const csrf = readCsrfToken();
    if (csrf) putHeaders['X-XSRF-TOKEN'] = csrf;
  }
  const putRes = await fetch(data.uploadUrl, {
    method: 'PUT',
    body: file,
    headers: putHeaders,
    credentials: isLocalApiUpload ? 'include' : 'omit',
  });
  if (!putRes.ok) throw await failure('put', putRes);

  const confirmRes = await fetch(`${API_URL}/media/confirm`, {
    method: 'POST',
    credentials: 'include',
    headers: mutatingHeaders(),
    body: JSON.stringify({
      publicUrl: data.publicUrl,
      mediaType,
      ...(trim ? { trimStartSeconds: trim.trimStartSeconds, trimEndSeconds: trim.trimEndSeconds } : {}),
    }),
  });
  if (!confirmRes.ok) throw await failure('confirm', confirmRes);
  return data.publicUrl;
}

/** Backend downloads the remote file and stores it in our S3/local storage (images only). */
export async function importMediaFromUrl(
  sourceUrl: string,
  mediaType: 'IMAGE' | 'LOGO' | 'COVER' = 'IMAGE',
): Promise<string> {
  const res = await fetch(`${API_URL}/media/import-url`, {
    method: 'POST',
    credentials: 'include',
    headers: mutatingHeaders(),
    body: JSON.stringify({ url: sourceUrl, mediaType }),
  });
  if (!res.ok) throw await failure('import', res);
  const data = (await res.json()) as PresignedResponse;
  return data.publicUrl;
}

/** The message to show for any media failure: a local check's own text, else the server's code. */
export function adminMediaErrorMessage(err: unknown): string {
  if (err instanceof DealerImageValidationError) return t(err.key);
  if (err instanceof AdminMediaError && err.step === 'put' && !err.data) return t('listing.media.uploadFailedServer');
  if (err instanceof TypeError) return t('listing.media.uploadFailedNetwork'); // fetch: connection lost
  return getApiErrorMessage(err, t('common.error'), t);
}
