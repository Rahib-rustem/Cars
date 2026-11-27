import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scrollToSection } from './scrollToListingSection';

describe('color to market reveal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) =>
      window.setTimeout(() => callback(0), 16));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => clearTimeout(id));
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 740 });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });
    document.body.innerHTML = '<div data-listing-group><h2>Bazar</h2><section id="listing-section-market"></section></div>';
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('waits for color collapse and aligns the card header, not its inner picker', () => {
    const card = document.querySelector('[data-listing-group]')!;
    const field = document.getElementById('listing-section-market')!;
    let cardTop = 900;
    vi.spyOn(card, 'getBoundingClientRect').mockImplementation(() => ({ top: cardTop, bottom: cardTop + 220, height: 220 } as DOMRect));
    vi.spyOn(field, 'getBoundingClientRect').mockImplementation(() => ({ top: cardTop + 60, bottom: cardTop + 220, height: 160 } as DOMRect));
    scrollToSection('market', 120);
    vi.advanceTimersByTime(300);
    expect(window.scrollTo).not.toHaveBeenCalled();
    cardTop = 600; // color picker finished collapsing
    vi.advanceTimersByTime(150);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 940, behavior: 'smooth' });
  });

  it('leaves the scroll alone when the market header is already visible', () => {
    vi.spyOn(document.querySelector('[data-listing-group]')!, 'getBoundingClientRect')
      .mockReturnValue({ top: 190, bottom: 410, height: 220 } as DOMRect);
    scrollToSection('market');
    vi.advanceTimersByTime(500);
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('cancels an earlier reveal queued in the same animation frame', () => {
    vi.spyOn(document.querySelector('[data-listing-group]')!, 'getBoundingClientRect')
      .mockReturnValue({ top: 600, bottom: 820, height: 220 } as DOMRect);
    scrollToSection('market');
    scrollToSection('market');
    vi.advanceTimersByTime(500);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });
});
