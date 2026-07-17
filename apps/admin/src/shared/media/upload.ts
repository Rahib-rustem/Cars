import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';

interface PresignedResponse {
  uploadUrl: string;
  publicUrl: string;
}

const API_URL = import.meta.env.DEV
  ? '/api'
  : ((import.meta.env.VITE_API_URL as string | undefined) ?? '/api');

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function uploadFileViaPresign(file: File, mediaType: 'IMAGE' | 'VIDEO' = 'IMAGE'): Promise<string> {
  const presignRes = await fetch(`${API_URL}/media/presign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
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
  if (data.uploadUrl.includes('/api/media/local/')) {
    Object.assign(putHeaders, authHeaders());
  }
  const putRes = await fetch(data.uploadUrl, { method: 'PUT', body: file, headers: putHeaders });
  if (!putRes.ok) throw new Error('upload failed');
  return data.publicUrl;
}

/** Backend downloads the remote file and stores it in our S3/local storage. */
export async function importMediaFromUrl(sourceUrl: string): Promise<string> {
  const res = await fetch(`${API_URL}/media/import-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ url: sourceUrl }),
  });
  if (!res.ok) throw new Error('import failed');
  const data = (await res.json()) as PresignedResponse;
  return data.publicUrl;
}
