import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';
import { Step3Media } from './Step3Media';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const uploadVideo = vi.fn();
const uploadFileViaPresign = vi.fn();
vi.mock('@/shared/hooks/useMediaUpload', () => ({
  resolveMediaUploadErrorMessage: () => 'listing.media.uploadFailed',
  uploadFileViaPresign: (...args: unknown[]) => uploadFileViaPresign(...args),
  // Real React state for `error` (via useState) so Step3Media's own setError calls (e.g. a hard
  // video rejection) actually re-render the error alert — a static stub would silently swallow
  // every setError call, since the stubbed `error` field would never change.
  useMediaUpload: () => {
    const [error, setError] = useState('');
    return {
      uploading: false,
      progress: '',
      error,
      uploadVideo,
      clearError: () => setError(''),
      setError,
    };
  },
}));

// handleUploadVideo validates directly (see its own doc comment: the trim modal now always
// opens on a valid pick, not only when the source needs trimming) and handleUploadImages
// validates images directly too — both mocked here since jsdom has no real media/image pipeline.
const validateListingImageFile = vi.fn();
const validateListingVideoFile = vi.fn();
vi.mock('@cars/shared/media', async () => {
  const actual = await vi.importActual<typeof import('@cars/shared/media')>('@cars/shared/media');
  return {
    ...actual,
    validateListingImageFile: (...args: Parameters<typeof actual.validateListingImageFile>) =>
      validateListingImageFile(...args),
    validateListingVideoFile: (...args: Parameters<typeof actual.validateListingVideoFile>) =>
      validateListingVideoFile(...args),
  };
});

function form(patch: Partial<ListingFormState> = {}): ListingFormState {
  return { ...EMPTY_FORM, ...patch };
}

/** The one thing that's allowed to differ by auth state — see Step3Media's own doc comment on
 * this prop. Every test in this file exercises both a signed-in caller (resolves undefined,
 * uploads are userId-scoped) and a guest (resolves a draftId) through the exact same component
 * code path, since that parity is the whole point of this architecture. */
function makeEnsureDraftId(draftId?: string) {
  return vi.fn(async () => draftId);
}

/** Wraps Step3Media with real `useState` for `form` (mirroring how CreateListingView actually
 * feeds `onChange` patches back in) so the blob → remote-URL swap in handleUploadImages — which
 * reads the current `form.imageUrls` back through a ref kept in sync on every render — sees a
 * form that actually updates, instead of a static prop frozen at the first render. */
function renderStep3(ensureDraftId: () => Promise<string | undefined> = makeEnsureDraftId()) {
  const onChange = vi.fn();

  function Harness() {
    const [formState, setFormState] = useState(form());
    return (
      <Step3Media
        form={formState}
        errors={[]}
        onChange={(patch) => {
          onChange(patch);
          setFormState((f) => ({ ...f, ...patch }));
        }}
        ensureDraftId={ensureDraftId}
      />
    );
  }

  render(
    <I18nProvider initialDictionary={az}>
      <Harness />
    </I18nProvider>,
  );
  return { onChange, ensureDraftId };
}

function videoInput(): HTMLInputElement {
  const input = document.querySelector('input[accept="video/mp4,video/quicktime"]');
  if (!input) throw new Error('video input not found');
  return input as HTMLInputElement;
}

function imageInput(): HTMLInputElement {
  const input = document.querySelector('input[accept="image/jpeg,image/png,image/webp"]');
  if (!input) throw new Error('image input not found');
  return input as HTMLInputElement;
}

function makeVideoFile(name = 'clip.mp4') {
  return new File(['x'], name, { type: 'video/mp4' });
}

function makeImageFile(name = 'photo.jpg') {
  return new File(['x'], name, { type: 'image/jpeg' });
}

async function confirmTrim() {
  await userEvent.click(screen.getByRole('button', { name: az['listing.media.trim.confirm'] }));
}

describe('Step3Media — video trim flow', () => {
  beforeEach(() => {
    uploadVideo.mockReset();
    uploadFileViaPresign.mockReset();
    validateListingImageFile.mockReset();
    validateListingImageFile.mockResolvedValue({ ok: true });
    validateListingVideoFile.mockReset();
    let blobCounter = 0;
    URL.createObjectURL = vi.fn(() => `blob:mock-url-${blobCounter++}`);
    URL.revokeObjectURL = vi.fn();
  });

  describe.each([
    { label: 'signed-in caller (no draftId)', draftId: undefined },
    { label: 'guest caller (draftId minted)', draftId: 'd1111111-1111-1111-1111-111111111111' },
  ])('$label', ({ draftId }) => {
    it('a video already within the limit still opens the trim modal (optional trim, not forced)', async () => {
      validateListingVideoFile.mockResolvedValue({ ok: true, durationSeconds: 40 });
      renderStep3(makeEnsureDraftId(draftId));

      await userEvent.upload(videoInput(), makeVideoFile());

      expect(await screen.findByText(az['listing.media.trim.title'])).toBeInTheDocument();
      expect(uploadVideo).not.toHaveBeenCalled();
    });

    it('confirming without touching the handles on an in-range video uploads the source untrimmed (no trim params, same draftId)', async () => {
      validateListingVideoFile.mockResolvedValue({ ok: true, durationSeconds: 40 });
      uploadVideo.mockResolvedValue({ url: 'https://cdn.example.com/video.mp4' });
      const { onChange } = renderStep3(makeEnsureDraftId(draftId));

      await userEvent.upload(videoInput(), makeVideoFile());
      await screen.findByText(az['listing.media.trim.title']);
      // Default selection on a 40s source (under the 90s cap) is already [0, 40] — the whole
      // clip — so confirming immediately, with no handle drag, is exactly "didn't want to trim".
      await confirmTrim();

      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith({ videoUrl: 'https://cdn.example.com/video.mp4' }),
      );
      expect(uploadVideo).toHaveBeenCalledWith(expect.any(File), undefined, draftId);
    });

    it('over the limit: opens the trim modal, then uploads with the chosen range and the same draftId', async () => {
      validateListingVideoFile.mockResolvedValue({ ok: false, error: 'needsTrim', durationSeconds: 120 });
      uploadVideo.mockResolvedValue({ url: 'https://cdn.example.com/trimmed.mp4' });
      const { onChange } = renderStep3(makeEnsureDraftId(draftId));

      await userEvent.upload(videoInput(), makeVideoFile());
      expect(await screen.findByText(az['listing.media.trim.title'])).toBeInTheDocument();

      // Default selection on a 120s source is clamped to [0, 90] — the 90s cap — which is a
      // real sub-range of the 120s source, so this is a genuine trim even untouched.
      await confirmTrim();

      await waitFor(() => expect(uploadVideo).toHaveBeenCalledTimes(1));
      expect(uploadVideo).toHaveBeenCalledWith(
        expect.any(File),
        expect.objectContaining({ trimStartSeconds: 0, trimEndSeconds: 90 }),
        draftId,
      );
      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith({ videoUrl: 'https://cdn.example.com/trimmed.mp4' }),
      );
      expect(screen.queryByText(az['listing.media.trim.title'])).not.toBeInTheDocument();
    });

    it('cancelling the trim modal uploads nothing and clears the candidate', async () => {
      validateListingVideoFile.mockResolvedValue({ ok: false, error: 'needsTrim', durationSeconds: 120 });
      renderStep3(makeEnsureDraftId(draftId));

      await userEvent.upload(videoInput(), makeVideoFile());
      expect(await screen.findByText(az['listing.media.trim.title'])).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: az['action.cancel'] }));

      expect(screen.queryByText(az['listing.media.trim.title'])).not.toBeInTheDocument();
      expect(uploadVideo).not.toHaveBeenCalled();
    });

    it('a hard rejection (too short/long entirely, or wrong type) surfaces the error, no modal, no upload', async () => {
      validateListingVideoFile.mockResolvedValue({ ok: false, error: 'duration' });
      renderStep3(makeEnsureDraftId(draftId));

      await userEvent.upload(videoInput(), makeVideoFile());

      expect(await screen.findByText(az['listing.media.videoDuration'])).toBeInTheDocument();
      expect(screen.queryByText(az['listing.media.trim.title'])).not.toBeInTheDocument();
      expect(uploadVideo).not.toHaveBeenCalled();
    });

    it('an image upload threads the same draftId into uploadFileViaPresign', async () => {
      uploadFileViaPresign.mockResolvedValue('https://cdn.example.com/photo.jpg');
      const { onChange } = renderStep3(makeEnsureDraftId(draftId));

      await userEvent.upload(imageInput(), makeImageFile());

      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith({
          imageUrls: ['https://cdn.example.com/photo.jpg'],
        }),
      );
      expect(uploadFileViaPresign).toHaveBeenCalledWith(
        expect.any(File),
        'IMAGE',
        undefined,
        draftId,
      );
    });
  });

  // Not matrixed over draftId: this covers ensureDraftId itself REJECTING — e.g. a guest's
  // first-ever request on the site, whose CSRF cookie mint (ensureCsrf, inside the real
  // ensureDraftId) dropped — regardless of what it would have resolved to.
  describe('ensureDraftId rejecting (e.g. the CSRF-cookie mint failed)', () => {
    it('handleUploadImages clears every blob tile from this batch and surfaces an error', async () => {
      const ensureDraftId = vi.fn().mockRejectedValue(new Error('network down'));
      const { onChange } = renderStep3(ensureDraftId);

      await userEvent.upload(imageInput(), [makeImageFile('a.jpg'), makeImageFile('b.jpg')]);

      await waitFor(() =>
        expect(onChange).toHaveBeenLastCalledWith({ imageUrls: [] }),
      );
      expect(await screen.findByText(az['listing.media.uploadFailed'])).toBeInTheDocument();
      expect(uploadFileViaPresign).not.toHaveBeenCalled();
    });

    /**
     * The trim modal itself opens fine regardless — ensureDraftId only runs once the user
     * confirms (see handleTrimConfirm). VideoTrimModal's own generic catch around onConfirm is
     * what surfaces this as a retry prompt (see VideoTrimModal.test.tsx for that UI's coverage);
     * this test's job is just confirming handleTrimConfirm actually throws instead of silently
     * swallowing the rejection.
     */
    it('a rejected draftId mint on confirm throws (VideoTrimModal catches it and offers retry)', async () => {
      validateListingVideoFile.mockResolvedValue({ ok: true, durationSeconds: 40 });
      const ensureDraftId = vi.fn().mockRejectedValue(new Error('network down'));
      renderStep3(ensureDraftId);

      await userEvent.upload(videoInput(), makeVideoFile());
      await screen.findByText(az['listing.media.trim.title']);
      await confirmTrim();

      expect(await screen.findByText(az['listing.media.trim.failed'])).toBeInTheDocument();
      expect(uploadVideo).not.toHaveBeenCalled();
    });
  });
});
