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

export async function uploadFileViaPresign(
  file: File,
  mediaType: 'IMAGE' | 'VIDEO' | 'LOGO' | 'COVER' = 'IMAGE',
): Promise<string> {
  const presignRes = await fetch(`${API_URL}/media/presign`, {
    method: 'POST',
    credentials: 'include',
    headers: mutatingHeaders(),
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      mediaType,
      fileSize: file.size,
    }),
  });
  if (!presignRes.ok) throw new Error('presign failed');
  const data = (await presignRes.json()) as PresignedResponse;

  const putHeaders: Record<string, string> = { 'Content-Type': file.type };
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
  if (!putRes.ok) throw new Error('upload failed');

  const confirmRes = await fetch(`${API_URL}/media/confirm`, {
    method: 'POST',
    credentials: 'include',
    headers: mutatingHeaders(),
    body: JSON.stringify({
      publicUrl: data.publicUrl,
      mediaType,
    }),
  });
  if (!confirmRes.ok) throw new Error('confirm failed');
  return data.publicUrl;
}

/** Backend downloads the remote file and stores it in our S3/local storage. */
export async function importMediaFromUrl(
  sourceUrl: string,
  mediaType: 'IMAGE' | 'VIDEO' | 'LOGO' | 'COVER' = 'IMAGE',
): Promise<string> {
  const res = await fetch(`${API_URL}/media/import-url`, {
    method: 'POST',
    credentials: 'include',
    headers: mutatingHeaders(),
    body: JSON.stringify({ url: sourceUrl, mediaType }),
  });
  if (!res.ok) throw new Error('import failed');
  const data = (await res.json()) as PresignedResponse;
  return data.publicUrl;
}
