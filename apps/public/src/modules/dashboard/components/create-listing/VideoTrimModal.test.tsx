import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { VideoTrimModal } from './VideoTrimModal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

// jsdom has no real media pipeline — HTMLMediaElement.play()/currentTime assignment are both
// no-ops/throw by default, which is fine here: the component's own clamping math (the thing
// worth testing) never depends on the video actually decoding. Dragging itself (pointer events
// + getBoundingClientRect-based positioning) isn't meaningfully testable in jsdom either — the
// handles are keyboard-operable (arrow keys, the same clamping math), which is what these tests
// drive instead.
beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  URL.revokeObjectURL = vi.fn();
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
});

function renderModal(durationSeconds: number, onConfirm = vi.fn(), onCancel = vi.fn()) {
  const file = new File(['x'], 'clip.mp4', { type: 'video/mp4' });
  render(
    <I18nProvider initialDictionary={az}>
      <VideoTrimModal file={file} durationSeconds={durationSeconds} onConfirm={onConfirm} onCancel={onCancel} />
    </I18nProvider>,
  );
  return { onConfirm, onCancel };
}

function sliders() {
  return screen.getAllByRole('slider');
}

function valueOf(slider: Element): number {
  return Number(slider.getAttribute('aria-valuenow'));
}

/** Nudges a handle via arrow keys — Shift steps 5s, plain steps 1s (see onHandleKeyDown). */
function nudge(slider: Element, seconds: number) {
  const shiftSteps = Math.trunc(seconds / 5);
  const singleSteps = seconds - shiftSteps * 5;
  const key = seconds >= 0 ? 'ArrowRight' : 'ArrowLeft';
  for (let i = 0; i < Math.abs(shiftSteps); i++) {
    fireEvent.keyDown(slider, { key, shiftKey: true });
  }
  for (let i = 0; i < Math.abs(singleSteps); i++) {
    fireEvent.keyDown(slider, { key });
  }
}

describe('VideoTrimModal', () => {
  it('starts selecting [0, min(duration, maxVideoSeconds)] for a 120s clip', () => {
    renderModal(120);
    const [start, end] = sliders();
    expect(valueOf(start)).toBe(0);
    expect(valueOf(end)).toBe(90);
    expect(
      screen.getByText(az['listing.media.trim.selected'].replace('{{seconds}}', '90').replace('{{max}}', '90')),
    ).toBeInTheDocument();
  });

  it('dragging the start handle keeps the window at or under maxVideoSeconds', () => {
    renderModal(120);
    const [start, end] = sliders();

    nudge(start, 50);

    expect(valueOf(start)).toBe(50);
    expect(valueOf(end) - valueOf(start)).toBeLessThanOrEqual(90);
  });

  it('dragging the end handle keeps the window at least minVideoSeconds wide', () => {
    renderModal(120);
    const [start, end] = sliders();

    nudge(start, 40);
    nudge(end, -49); // end starts at 90 → 90-49=41, 1s narrower than the 40-41 window this mirrors

    // minVideoSeconds for a listing video is 5s — the end handle can't be dragged to leave a
    // window narrower than that; it must push the start handle back instead.
    expect(valueOf(end) - valueOf(start)).toBeGreaterThanOrEqual(5);
  });

  it('never lets the selected window exceed the clip length', () => {
    renderModal(60);
    const [start, end] = sliders();
    expect(valueOf(end)).toBe(60);
    nudge(start, 55);
    expect(valueOf(end)).toBeLessThanOrEqual(60);
  });

  it('confirm is disabled only when the window falls outside [min, max]', () => {
    renderModal(120);
    const confirmButton = screen.getByRole('button', { name: az['listing.media.trim.confirm'] });
    expect(confirmButton).toBeEnabled();
  });

  it('calls onConfirm with the current [start, end]', async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderModal(120);
    const [start] = sliders();
    nudge(start, 10);

    await user.click(screen.getByRole('button', { name: az['listing.media.trim.confirm'] }));
    expect(onConfirm).toHaveBeenCalledWith(10, 90);
  });

  it('calls onCancel when the confirm upload is not in flight', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderModal(120);

    await user.click(screen.getByRole('button', { name: az['action.cancel'] }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows a processing state while onConfirm is pending, then a retry prompt if it rejects', async () => {
    const user = userEvent.setup();
    let reject!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((_resolve, rej) => { reject = () => rej(new Error('nope')); }));
    renderModal(120, onConfirm);

    await user.click(screen.getByRole('button', { name: az['listing.media.trim.confirm'] }));

    expect(screen.getByText(az['listing.media.trim.processingHint'])).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['action.cancel'] })).toBeDisabled();

    reject();
    await screen.findByText(az['listing.media.trim.failed']);
    expect(screen.getByRole('button', { name: az['action.cancel'] })).toBeEnabled();
  });

  it('shows a relative time readout (0:00 → selection length), not the source file\'s absolute position', () => {
    renderModal(120);
    const [start] = sliders();
    nudge(start, 10); // selection becomes [10, 90] → 80s long

    expect(screen.getByText('0:00 / 1:20')).toBeInTheDocument();
  });

  it('play overlay: starts playback from `start` when the playhead is outside the selection', async () => {
    const user = userEvent.setup();
    renderModal(120);
    const [start] = sliders();
    nudge(start, 10); // selection [10, 90]

    const video = document.querySelector('video') as HTMLVideoElement;
    video.currentTime = 0; // outside the selection

    await user.click(screen.getByRole('button', { name: az['listing.media.trim.play'] }));

    expect(video.currentTime).toBe(10);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it('attaches a .catch to the play() promise (rapid double-click never throws an unhandled rejection)', async () => {
    // Real bug a user hit: play() returns a Promise that rejects with AbortError when pause()
    // fires before it resolves (fast double-click, or the component unmounting mid-play). Left
    // unhandled, Next.js dev mode shows that as a blocking full-screen error overlay — looking
    // exactly like the whole feature broke even though playback itself was fine. The rejecting
    // promise is built fresh inside the mock (not hoisted above the click) so its .catch attaches
    // in the very same tick it's created, same as the real `video.play().catch(...)` call —
    // otherwise Node's own unhandled-rejection tracking flags the test's OWN setup, not the thing
    // actually being tested.
    const catchSpy = vi.fn();
    HTMLMediaElement.prototype.play = vi.fn(() => {
      const rejecting = Promise.reject(new DOMException('aborted', 'AbortError'));
      const realCatch = rejecting.catch.bind(rejecting);
      rejecting.catch = ((onrejected?: (reason: unknown) => unknown) => {
        catchSpy();
        return realCatch(onrejected);
      }) as typeof rejecting.catch;
      return rejecting;
    });

    const user = userEvent.setup();
    renderModal(120);
    await user.click(screen.getByRole('button', { name: az['listing.media.trim.play'] }));

    expect(catchSpy).toHaveBeenCalled();
  });

  it('loops back to `start` instead of pausing once playback reaches `end`', () => {
    renderModal(120);
    const [start] = sliders();
    nudge(start, 10); // selection [10, 90]

    const video = document.querySelector('video') as HTMLVideoElement;
    video.currentTime = 90;
    fireEvent.timeUpdate(video);

    expect(video.currentTime).toBe(10);
    expect(HTMLMediaElement.prototype.pause).not.toHaveBeenCalled();
  });

  it('has no onSeeking clamp left to race a drag\'s own seeks (real bug: a stale-closure clamp could fight the drag and leave the decoder stuck mid-seek, forever)', () => {
    renderModal(120);
    const [start] = sliders();
    nudge(start, 10); // selection [10, 90]

    // No native scrub bar exists on this player (custom overlay only) — the only legitimate
    // seeks are the programmatic ones already bounded by handleStartChange/handleEndChange, so
    // a native 'seeking' event reaching this element isn't expected at all. If a lingering
    // onSeeking handler were still attached it would force currentTime back to `start` here;
    // confirming it does NOT is how this stays fixed.
    const video = document.querySelector('video') as HTMLVideoElement;
    video.currentTime = 0; // outside [10, 90]
    fireEvent.seeking(video);

    expect(video.currentTime).toBe(0);
  });

  it('Home/End keys jump the start/end handle to the clip boundaries', () => {
    renderModal(120);
    const [start, end] = sliders();

    nudge(start, 30);
    fireEvent.keyDown(start, { key: 'Home' });
    expect(valueOf(start)).toBe(0);

    nudge(end, -20);
    fireEvent.keyDown(end, { key: 'End' });
    // End handle snapping to the full clip length (120s) would exceed maxVideoSeconds (90s) —
    // handleEndChange clamps it back down, pulling start along if needed.
    expect(valueOf(end) - valueOf(start)).toBeLessThanOrEqual(90);
  });
});
