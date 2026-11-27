import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import { ListingFormTestEnv } from '../test/ListingFormTestEnv';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';
import { Step3Media } from './Step3Media';

/**
 * Create-listing photo step, screen states (docs/flows/media/CASES.md MEDIA-WEB-0xx): first
 * render, in-flight tile, success, client rejection with its real reason, duplicate, limit,
 * server failure, remove, set-primary, guest/signed-in parity, en. The upload call and the
 * decoders are stubbed — the request shapes are covered in useMediaUpload.test.ts.
 */
const uploadListingPhoto = vi.fn();
const discardUpload = vi.fn();
vi.mock('./listingFormApis', async () => {
  const actual = await vi.importActual<typeof import('./listingFormApis')>('./listingFormApis');
  return {
    ...actual,
    useMediaApi: () => ({
      ...actual.useMediaApi(),
      uploadListingPhoto: (...args: unknown[]) => uploadListingPhoto(...args),
      discardUpload: (...args: unknown[]) => discardUpload(...args),
    }),
  };
});

const validateListingImageFile = vi.fn();
vi.mock('@cars/shared/media', async () => {
  const actual = await vi.importActual<typeof import('@cars/shared/media')>('@cars/shared/media');
  return {
    ...actual,
    validateListingImageFile: (f: File) => validateListingImageFile(f),
  };
});

function renderStep3(opts: { draftId?: string; initial?: Partial<ListingFormState>; dict?: Record<string, string> } = {}) {
  const onChange = vi.fn();
  const ensureDraftId = vi.fn(async () => opts.draftId);
  let latest: ListingFormState = { ...EMPTY_FORM, ...opts.initial };
  function Harness() {
    const [form, setForm] = useState<ListingFormState>(latest);
    return (
      <Step3Media
        form={form}
        errors={[]}
        ensureDraftId={ensureDraftId}
        onChange={(patch) => {
          onChange(patch);
          setForm((f) => {
            latest = { ...f, ...patch };
            return latest;
          });
        }}
      />
    );
  }
  render(
    <ListingFormTestEnv dictionary={(opts.dict ?? az) as typeof az}>
      <Harness />
    </ListingFormTestEnv>,
  );
  return { onChange, ensureDraftId, form: () => latest };
}

const imageInput = () => document.querySelector('input[accept="image/jpeg,image/png,image/webp"]') as HTMLInputElement;
let n = 0;
const photo = (content = `p-${n++}`) => new File([content], `${content}.jpg`, { type: 'image/jpeg' });
const tiles = () => Array.from(document.querySelectorAll('img')).map((i) => i.getAttribute('src'));

beforeEach(() => {
  uploadListingPhoto.mockReset();
  discardUpload.mockReset();
  validateListingImageFile.mockReset();
  validateListingImageFile.mockResolvedValue({ ok: true });
  let blob = 0;
  URL.createObjectURL = vi.fn(() => `blob:t-${blob++}`);
  URL.revokeObjectURL = vi.fn();
});

describe('Step3Media — photo step states', () => {
  it('first render: three angle slots, 0/3 checklist, min-photo warning, add button, no error', () => {
    renderStep3();
    expect(screen.getByText('Mütləq bucaqlar: 0/3')).toBeInTheDocument();
    expect(screen.getByText(az['listing.media.minPhotosWarning'])).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['listing.media.addPhoto'] })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(tiles()).toEqual([]);
  });

  it('in flight: the tile shows only "Yüklənir…" (no local image), then the server\'s stored copy', async () => {
    let finish!: (url: string) => void;
    uploadListingPhoto.mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const { form } = renderStep3();
    await userEvent.upload(imageInput(), photo());
    expect(await screen.findByText(az['listing.media.uploading'])).toBeInTheDocument();
    expect(tiles()).toEqual([]); // the preview is never the local file
    // «Yüklənir…» shows while the file is still being checked — under load the upload call (which
    // hands us `finish`) can come later; wait for it instead of racing it (flaked in the pre-push run)
    await waitFor(() => expect(uploadListingPhoto).toHaveBeenCalled());
    finish('http://s/1/photos/a.jpg');
    await waitFor(() => expect(form().imageUrls).toEqual(['http://s/1/photos/a.jpg']));
    await waitFor(() => expect(screen.queryByText(az['listing.media.uploading'])).toBeNull(), { timeout: 2000 });
    expect(screen.getByText('Mütləq bucaqlar: 1/3')).toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:t-0');
    expect(tiles()).toEqual(['http://s/1/photos/a.jpg']);
  });

  it('three photos: checklist 3/3, warning gone, first is the primary', async () => {
    uploadListingPhoto.mockImplementation(async (f: File) => `http://s/1/photos/${f.name}`);
    const { form } = renderStep3();
    await userEvent.upload(imageInput(), [photo('a'), photo('b'), photo('c')]);
    await waitFor(() => expect(form().imageUrls).toEqual(['http://s/1/photos/a.jpg', 'http://s/1/photos/b.jpg', 'http://s/1/photos/c.jpg']), { timeout: 4000 });
    expect(screen.getByText('Mütləq bucaqlar: 3/3')).toBeInTheDocument();
    expect(screen.queryByText(az['listing.media.minPhotosWarning'])).toBeNull();
    expect(screen.getAllByText(az['listing.media.primaryBadge'])).toHaveLength(1);
  });

  it('a photo the rules refuse: its real reason is shown, the tile is removed, nothing is uploaded', async () => {
    validateListingImageFile.mockResolvedValue({ ok: false, error: 'dimensions' });
    const { form } = renderStep3();
    await userEvent.upload(imageInput(), photo());
    expect(await screen.findByText(az['listing.media.imageDimensions'])).toBeInTheDocument();
    expect(form().imageUrls).toEqual([]);
    expect(uploadListingPhoto).not.toHaveBeenCalled();
  });

  it('the same photo twice: the second is refused as a duplicate before upload', async () => {
    uploadListingPhoto.mockImplementation(async (f: File) => `http://s/1/photos/${f.name}-${Math.random()}`);
    const { form } = renderStep3();
    await userEvent.upload(imageInput(), photo('same'));
    await waitFor(() => expect(form().imageUrls).toHaveLength(1));
    await userEvent.upload(imageInput(), photo('same'));
    expect(await screen.findByText(az['listing.media.imageDuplicate'])).toBeInTheDocument();
    expect(form().imageUrls).toHaveLength(1);
    expect(uploadListingPhoto).toHaveBeenCalledTimes(1);
  });

  it('more than 25 in total: refused up front, nothing added', async () => {
    const existing = Array.from({ length: 24 }, (_, i) => `http://s/1/photos/${i}.jpg`);
    renderStep3({ initial: { imageUrls: existing } });
    await userEvent.upload(imageInput(), [photo(), photo()]);
    expect(await screen.findByText(az['listing.media.maxPhotos'])).toBeInTheDocument();
    expect(uploadListingPhoto).not.toHaveBeenCalled();
  });

  it('server refuses (e.g. 400 media.image_blurry): the server reason is shown, the tile goes', async () => {
    uploadListingPhoto.mockRejectedValue({ isAxiosError: true, response: { status: 400, data: { status: 400, code: 'media.image_blurry' } } });
    const { form } = renderStep3();
    await userEvent.upload(imageInput(), photo());
    expect(await screen.findByText(az['error.media.image_blurry' as keyof typeof az] as string)).toBeInTheDocument();
    expect(form().imageUrls).toEqual([]);
  });

  it('one failure in a batch does not stop the rest', async () => {
    uploadListingPhoto
      .mockResolvedValueOnce('http://s/1/photos/ok1.jpg')
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce('http://s/1/photos/ok3.jpg');
    const { form } = renderStep3();
    await userEvent.upload(imageInput(), [photo(), photo(), photo()]);
    await waitFor(() => expect(form().imageUrls).toEqual(['http://s/1/photos/ok1.jpg', 'http://s/1/photos/ok3.jpg']), { timeout: 4000 });
    expect(screen.getByText(az['listing.media.uploadFailed'])).toBeInTheDocument();
  });

  it('remove and set-primary change the form order (the first URL is what becomes is_primary)', async () => {
    const urls = ['http://s/1/photos/a.jpg', 'http://s/1/photos/b.jpg', 'http://s/1/photos/c.jpg'];
    const { form } = renderStep3({ initial: { imageUrls: urls } });
    await userEvent.click(screen.getAllByRole('button', { name: az['listing.media.setPrimary'] })[1]);
    expect(form().imageUrls[0]).toBe('http://s/1/photos/c.jpg');
    await userEvent.click(screen.getAllByRole('button', { name: az['listing.media.remove'] })[0]);
    expect(form().imageUrls).not.toContain('http://s/1/photos/c.jpg');
    expect(form().imageUrls).toHaveLength(2);
  }, 15_000); // pure clicks, but the pre-push run tests every package at once — 5 s was not enough

  it.each([undefined, 'd3333333-3333-3333-3333-333333333333'])(
    'removing a photo uploaded on this visit deletes it on the server at once (draftId %s); a listing\'s existing photo is not',
    async (draftId) => {
      uploadListingPhoto.mockResolvedValue('http://s/1/photos/new.jpg');
      const { form } = renderStep3({ draftId, initial: { imageUrls: ['http://s/1/photos/existing.jpg'] } });
      await userEvent.upload(imageInput(), photo());
      await waitFor(() => expect(form().imageUrls).toEqual(['http://s/1/photos/existing.jpg', 'http://s/1/photos/new.jpg']), { timeout: 4000 });
      await waitFor(() => expect(screen.queryByText(az['listing.media.uploading'])).toBeNull(), { timeout: 2000 });

      await userEvent.click(screen.getAllByRole('button', { name: az['listing.media.remove'] })[1]);
      expect(discardUpload).toHaveBeenCalledWith('http://s/1/photos/new.jpg', draftId);

      await userEvent.click(screen.getAllByRole('button', { name: az['listing.media.remove'] })[0]);
      expect(form().imageUrls).toEqual([]);
      expect(discardUpload).toHaveBeenCalledTimes(1); // the existing photo is left for the listing update
    },
  );

  it.each([undefined, 'd2222222-2222-2222-2222-222222222222'])('auth state %s: identical calls, only the draftId differs', async (draftId) => {
    uploadListingPhoto.mockResolvedValue('http://s/x.jpg');
    const { ensureDraftId } = renderStep3({ draftId });
    await userEvent.upload(imageInput(), photo());
    await waitFor(() => expect(uploadListingPhoto).toHaveBeenCalledWith(expect.any(File), draftId));
    expect(ensureDraftId).toHaveBeenCalledTimes(1);
  });

  it('en: the step speaks English', () => {
    renderStep3({ dict: en as unknown as Record<string, string> });
    expect(screen.getByRole('button', { name: (en as Record<string, string>)['listing.media.addPhoto'] })).toBeInTheDocument();
    expect(screen.getByText((en as Record<string, string>)['listing.media.minPhotosWarning'])).toBeInTheDocument();
  });

  it('a11y: every tile action has an accessible name', () => {
    renderStep3({ initial: { imageUrls: ['http://s/1/photos/a.jpg', 'http://s/1/photos/b.jpg'] } });
    const region = document.querySelector('section') as HTMLElement;
    expect(within(region).getAllByRole('button', { name: az['listing.media.remove'] })).toHaveLength(2);
    expect(within(region).getAllByRole('button', { name: az['listing.media.setPrimary'] })).toHaveLength(1);
  });
});
