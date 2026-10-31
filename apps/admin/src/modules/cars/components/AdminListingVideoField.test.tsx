import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminCar } from '@cars/types';

/**
 * Admin listing form — the listing video (UPLOAD-INVENTORY INV-015, docs/flows/media/CASES.md
 * MEDIA-INV-015): the site's rules, the cut made by the server, and an edit that keeps the video.
 */
const validateListingVideoFile = vi.fn();
vi.mock('@cars/shared/media', async () => {
  const actual = await vi.importActual<typeof import('@cars/shared/media')>('@cars/shared/media');
  return { ...actual, validateListingVideoFile: (f: File) => validateListingVideoFile(f) };
});
const uploadFileViaPresign = vi.fn();
vi.mock('@/shared/media/upload', async () => {
  const actual = await vi.importActual<typeof import('@/shared/media/upload')>('@/shared/media/upload');
  return { ...actual, uploadFileViaPresign: (...a: unknown[]) => uploadFileViaPresign(...a) };
});

const { AdminListingVideoField } = await import('./AdminListingVideoField');
const { carToForm, toRequest } = await import('./CarFormModal');

const video = () => new File([new Uint8Array([0, 0, 0, 0x18])], 'car.mp4', { type: 'video/mp4' });

function setup(value = '') {
  const onChange = vi.fn();
  const onError = vi.fn();
  render(<AdminListingVideoField value={value} onChange={onChange} onError={onError} />);
  return { onChange, onError };
}

async function pick() {
  await userEvent.upload(screen.getByTestId('admin-video-input'), video());
}

beforeEach(() => {
  validateListingVideoFile.mockReset();
  uploadFileViaPresign.mockReset();
});

describe('AdminListingVideoField', () => {
  it('a video within 90 s goes up whole (no cut sent)', async () => {
    validateListingVideoFile.mockResolvedValue({ ok: true, durationSeconds: 40 });
    uploadFileViaPresign.mockResolvedValue('https://cdn/v.mp4');
    const { onChange } = setup();
    await pick();
    await userEvent.click(await screen.findByRole('button', { name: 'Təsdiqlə və yüklə' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('https://cdn/v.mp4'));
    expect(uploadFileViaPresign).toHaveBeenCalledWith(expect.any(File), 'VIDEO', undefined);
  });

  it('a 5-minute video is cut by the server: start typed, end = start + 90 s', async () => {
    validateListingVideoFile.mockResolvedValue({ ok: false, error: 'needsTrim', durationSeconds: 300 });
    uploadFileViaPresign.mockResolvedValue('https://cdn/v.mp4');
    setup();
    await pick();
    const startInput = await screen.findByLabelText('Başlanğıc');
    await userEvent.clear(startInput);
    await userEvent.type(startInput, '30');
    expect(screen.getByLabelText('Son')).toHaveValue(120);
    await userEvent.click(screen.getByRole('button', { name: 'Təsdiqlə və yüklə' }));
    await waitFor(() =>
      expect(uploadFileViaPresign).toHaveBeenCalledWith(expect.any(File), 'VIDEO', { trimStartSeconds: 30, trimEndSeconds: 120 }),
    );
  });

  it('a refused file shows its own reason and uploads nothing', async () => {
    validateListingVideoFile.mockResolvedValue({ ok: false, error: 'size' });
    const { onError } = setup();
    await pick();
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Video çox böyükdür (maks. 200MB)'));
    expect(uploadFileViaPresign).not.toHaveBeenCalled();
  });

  it("a refused upload keeps the server's reason", async () => {
    validateListingVideoFile.mockResolvedValue({ ok: true, durationSeconds: 20 });
    const { AdminMediaError } = await import('@/shared/media/upload');
    uploadFileViaPresign.mockRejectedValue(new AdminMediaError('confirm', 400, { status: 400, code: 'media.video_too_large' }));
    const { onError, onChange } = setup();
    await pick();
    await userEvent.click(await screen.findByRole('button', { name: 'Təsdiqlə və yüklə' }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError.mock.calls[0][0]).not.toBe('Xəta baş verdi');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('the existing video can be removed', async () => {
    const { onChange } = setup('https://cdn/old.mp4');
    await userEvent.click(screen.getByRole('button', { name: 'Sil' }));
    expect(onChange).toHaveBeenCalledWith('');
  });
});

describe('admin listing save carries the video', () => {
  const car = {
    make: 'Kia', model: 'K5', year: 2021, price: 1, mileage: 1, color: 'Ağ', fuelType: 'GASOLINE',
    transmission: 'AUTOMATIC', condition: 'USED', isOfficial: false, hasShowroom: false, vinVerified: false,
    availableByOrder: false, barterPossible: false, creditAvailable: false,
    media: [
      ...[0, 1, 2].map((i) => ({ id: i, url: `https://cdn/p${i}.jpg`, mediaType: 'IMAGE', displayOrder: i })),
      { id: 9, url: 'https://cdn/v.mp4', mediaType: 'VIDEO', displayOrder: 3 },
    ],
  } as unknown as AdminCar;

  it("an edit re-sends the owner's video — before 2026-10-31 it was dropped on every admin save", () => {
    expect(toRequest(carToForm(car))?.videoUrl).toBe('https://cdn/v.mp4');
  });

  it('a removed video is sent as none', () => {
    expect(toRequest({ ...carToForm(car), videoUrl: '' })?.videoUrl).toBeUndefined();
  });
});
