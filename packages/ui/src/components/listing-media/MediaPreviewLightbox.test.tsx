import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaPreviewLightbox } from './MediaPreviewLightbox';

const labels = {
  openFullscreen: 'Open fullscreen',
  close: 'Close',
  previous: 'Previous',
  next: 'Next',
  photoOf: (current: number, total: number) => `${current} of ${total}`,
  play: 'Play',
  pause: 'Pause',
};

// jsdom has no real media pipeline — currentTime assignment and play()/pause() are no-ops/mocked
// below, which is fine here: the clamping/looping math (the thing worth testing) never depends
// on the video actually decoding.
beforeEach(() => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
});

describe('MediaPreviewLightbox', () => {
  it('without a trim range: renders the native player untouched (an already-correct file)', () => {
    render(
      <MediaPreviewLightbox
        open
        items={[{ type: 'video', url: 'https://cdn.example.com/real.mp4' }]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
      />,
    );

    const video = document.querySelector('video') as HTMLVideoElement;
    expect(video.hasAttribute('controls')).toBe(true);
    expect(video.hasAttribute('autoplay')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
  });

  it('with a trim range: no native controls, starts paused with a custom play overlay', () => {
    render(
      <MediaPreviewLightbox
        open
        items={[{ type: 'video', url: 'blob:pending-source' }]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
        videoTrimRange={{ trimStartSeconds: 30, trimEndSeconds: 40 }}
      />,
    );

    const video = document.querySelector('video') as HTMLVideoElement;
    expect(video.hasAttribute('controls')).toBe(false);
    expect(video.hasAttribute('autoplay')).toBe(false);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.getByText('0:00 / 0:10')).toBeInTheDocument();
  });

  it('seeks to trimStart on load, and clicking play starts there', async () => {
    const user = userEvent.setup();
    render(
      <MediaPreviewLightbox
        open
        items={[{ type: 'video', url: 'blob:pending-source' }]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
        videoTrimRange={{ trimStartSeconds: 30, trimEndSeconds: 40 }}
      />,
    );

    const video = document.querySelector('video') as HTMLVideoElement;
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(30);

    video.currentTime = 0; // simulate the playhead having drifted outside the selection
    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(video.currentTime).toBe(30);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it('loops back to trimStart instead of playing past trimEnd', () => {
    render(
      <MediaPreviewLightbox
        open
        items={[{ type: 'video', url: 'blob:pending-source' }]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
        videoTrimRange={{ trimStartSeconds: 30, trimEndSeconds: 40 }}
      />,
    );

    const video = document.querySelector('video') as HTMLVideoElement;
    video.currentTime = 40;
    fireEvent.timeUpdate(video);

    expect(video.currentTime).toBe(30);
  });

  it('has no onSeeking clamp left (real bug: a stale-closure clamp could fight the loop reset and leave the decoder stuck mid-seek)', () => {
    render(
      <MediaPreviewLightbox
        open
        items={[{ type: 'video', url: 'blob:pending-source' }]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
        videoTrimRange={{ trimStartSeconds: 30, trimEndSeconds: 40 }}
      />,
    );

    const video = document.querySelector('video') as HTMLVideoElement;
    video.currentTime = 80; // outside [30, 40]
    fireEvent.seeking(video);

    expect(video.currentTime).toBe(80);
  });

  it('resets to the trim start when switching to a different lightbox item', () => {
    const { rerender } = render(
      <MediaPreviewLightbox
        open
        items={[
          { type: 'video', url: 'blob:first' },
          { type: 'video', url: 'blob:second' },
        ]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
        videoTrimRange={{ trimStartSeconds: 30, trimEndSeconds: 40 }}
      />,
    );

    expect(screen.getByText('0:00 / 0:10')).toBeInTheDocument();

    rerender(
      <MediaPreviewLightbox
        open
        items={[
          { type: 'video', url: 'blob:first' },
          { type: 'video', url: 'blob:second' },
        ]}
        index={1}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        labels={labels}
        videoTrimRange={{ trimStartSeconds: 5, trimEndSeconds: 25 }}
      />,
    );

    expect(screen.getByText('0:00 / 0:20')).toBeInTheDocument();
  });
});
