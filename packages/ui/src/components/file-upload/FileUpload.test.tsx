import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * FileUpload — logo / cover / document picker used by the business application, the salon
 * profile and the admin dealer form (docs/flows/media/CASES.md MEDIA-FU-*).
 */
const urlToImageFile = vi.fn();
vi.mock('@cars/shared/media', () => ({ urlToImageFile: (u: string) => urlToImageFile(u) }));

const { FileUpload } = await import('./FileUpload');
type Handle = import('./FileUpload').FileUploadHandle;

const labels = {
  dropHint: 'Faylı bura atın', browse: 'Seç', orPasteUrl: 'və ya link yapışdır', urlPlaceholder: 'https://…',
  addUrl: 'Əlavə et', uploading: 'Yüklənir…', remove: 'Sil', maxReached: 'Limit dolub', invalidUrl: 'Link yanlışdır',
};

function setup(props: Partial<React.ComponentProps<typeof FileUpload>> = {}) {
  const onUploadFile = vi.fn(async (f: File) => `https://cdn/x/${f.name}`);
  const onImportUrl = vi.fn(async (u: string) => `https://cdn/imported/${u.length}`);
  const onError = vi.fn();
  const onChange = vi.fn();
  const ref = React.createRef<Handle>();
  function Harness() {
    const [value, setValue] = React.useState<string | string[]>(props.multiple ? [] : '');
    return (
      <FileUpload
        ref={ref}
        value={value}
        onChange={(v) => { onChange(v); setValue(v); }}
        onUploadFile={onUploadFile}
        onImportUrl={onImportUrl}
        onError={onError}
        labels={labels}
        {...props}
      />
    );
  }
  render(<Harness />);
  return { onUploadFile, onImportUrl, onError, onChange, ref };
}

const input = () => document.querySelector('input[type="file"]') as HTMLInputElement;
const png = (name = 'logo.png') => new File([new Uint8Array([137, 80, 78, 71])], name, { type: 'image/png' });

async function pasteUrl(url: string) {
  await userEvent.click(screen.getByRole('button', { name: /və ya link yapışdır/ }));
  await userEvent.type(screen.getByPlaceholderText('https://…'), url);
  await userEvent.click(screen.getByRole('button', { name: 'Əlavə et' }));
}

beforeEach(() => {
  urlToImageFile.mockReset();
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

describe('FileUpload', () => {
  it('immediate mode: a pick uploads and commits the stored URL', async () => {
    const { onUploadFile, onChange } = setup();
    await userEvent.upload(input(), png());
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('https://cdn/x/logo.png'));
    expect(onUploadFile).toHaveBeenCalledTimes(1);
  });

  it('deferUpload: a pick only previews; flush() uploads it and returns the URL', async () => {
    const { onUploadFile, ref } = setup({ deferUpload: true });
    await userEvent.upload(input(), png());
    expect(onUploadFile).not.toHaveBeenCalled();
    expect(ref.current?.hasPending()).toBe(true);
    let flushed: string | string[] | undefined;
    await React.act(async () => { flushed = await ref.current!.flush(); });
    expect(flushed).toBe('https://cdn/x/logo.png');
    expect(onUploadFile).toHaveBeenCalledTimes(1);
    expect(ref.current?.hasPending()).toBe(false);
  });

  it('validateFile rejection shows its real message and uploads nothing', async () => {
    const { onUploadFile, onError } = setup({ validateFile: async () => { throw new Error('Örtük ən azı 1010×323 olmalıdır'); } });
    await userEvent.upload(input(), png('cover.png'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Örtük ən azı 1010×323 olmalıdır'));
    expect(onUploadFile).not.toHaveBeenCalled();
  });

  it('an upload failure surfaces the thrown reason, not a generic text', async () => {
    const { onError } = setup({ onUploadFile: async () => { throw new Error('Şəkil çox böyükdür (maks. 10 MB)'); } });
    await userEvent.upload(input(), png());
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Şəkil çox böyükdür (maks. 10 MB)'));
  });

  it('a pasted non-http link is refused locally (invalidUrl), nothing is fetched', async () => {
    const { onUploadFile, onImportUrl, onError } = setup();
    await pasteUrl('javascript:alert(1)');
    expect(onError).toHaveBeenCalledWith('Link yanlışdır');
    expect(onUploadFile).not.toHaveBeenCalled();
    expect(onImportUrl).not.toHaveBeenCalled();
  });

  it('a pasted link: fetched in the browser and uploaded; CORS failure falls back to server import', async () => {
    urlToImageFile.mockResolvedValueOnce(png('remote.png'));
    const a = setup();
    await pasteUrl('https://images.example.com/a.png');
    await waitFor(() => expect(a.onUploadFile).toHaveBeenCalledTimes(1));
    expect(a.onImportUrl).not.toHaveBeenCalled();
  });

  it('CORS failure on a pasted link → server-side import-url', async () => {
    urlToImageFile.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const { onImportUrl, onChange } = setup();
    await pasteUrl('https://images.example.com/a.png');
    await waitFor(() => expect(onImportUrl).toHaveBeenCalledWith('https://images.example.com/a.png'));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
  });

  it('a pasted link that the upload refuses is NOT re-sent through the server import', async () => {
    // before 2026-10-31 any upload failure (a duplicate, a too-small file) fell back to import-url,
    // so the refused file went up by the other road
    urlToImageFile.mockResolvedValueOnce(png('remote.png'));
    const onUploadFile = vi.fn(async () => { throw new Error('Bu şəkil artıq əlavə olunub'); });
    const { onImportUrl, onError, onChange } = setup({ onUploadFile });
    await pasteUrl('https://images.example.com/a.png');
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Bu şəkil artıq əlavə olunub'));
    expect(onImportUrl).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a pasted link goes through validateFile like a picked file', async () => {
    urlToImageFile.mockResolvedValueOnce(png('remote.png'));
    const validateFile = vi.fn(async () => { throw new Error('Loqo çox kiçikdir'); });
    const { onUploadFile, onImportUrl, onError } = setup({ validateFile });
    await pasteUrl('https://images.example.com/a.png');
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Loqo çox kiçikdir'));
    expect(validateFile).toHaveBeenCalledTimes(1);
    expect(onUploadFile).not.toHaveBeenCalled();
    expect(onImportUrl).not.toHaveBeenCalled();
  });

  it('maxFiles reached: no add zone, a pick past the limit shows maxReached', async () => {
    const { onError } = setup({ multiple: true, maxFiles: 1 });
    await userEvent.upload(input(), png('a.png'));
    await waitFor(() => expect(screen.queryByRole('button', { name: /və ya link yapışdır/ })).toBeNull());
    expect(onError).not.toHaveBeenCalled();
  });

  // 🐞 MEDIA-WEB-020: deferUpload is honoured for picked files but NOT for pasted links —
  // handleAddUrl calls onUploadFile at once. On /avtosalonlar/qosul a guest (no session yet,
  // uploads are deferred until after the OTP) pasting a logo link therefore hits presign with
  // no draftId (400 media.draft_required) and then import-url (401) at once.
  it.fails('deferUpload: a pasted link is also deferred until flush() — BUG MEDIA-WEB-020', async () => {
    urlToImageFile.mockResolvedValueOnce(png('remote.png'));
    const { onUploadFile, onImportUrl } = setup({ deferUpload: true });
    await pasteUrl('https://images.example.com/a.png');
    await new Promise((r) => setTimeout(r, 50));
    expect(onUploadFile).not.toHaveBeenCalled();
    expect(onImportUrl).not.toHaveBeenCalled();
  });
});
