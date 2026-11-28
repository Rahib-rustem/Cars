import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scrollContainerOf, scrollFormTo, scrollToSection } from './scrollToListingSection';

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

/** FLOW §9 #15 (2026-11-27): inside the admin shell the form scrolls `<main>`, never the page. */
describe('scroll inside a container (admin <main>)', () => {
  let main: HTMLElement;
  let section: HTMLElement;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) =>
      window.setTimeout(() => callback(0), 16));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => clearTimeout(id));
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });
    document.body.innerHTML =
      '<main style="overflow-y:auto"><div data-listing-progress></div><section id="listing-section-photos"></section></main>';
    main = document.querySelector('main')!;
    section = document.getElementById('listing-section-photos')!;
    Object.defineProperty(main, 'scrollHeight', { configurable: true, value: 3000 });
    Object.defineProperty(main, 'clientHeight', { configurable: true, value: 704 });
    main.scrollTop = 200;
    main.scrollTo = vi.fn() as unknown as typeof main.scrollTo;
    vi.spyOn(main, 'getBoundingClientRect').mockReturnValue({ top: 64, bottom: 768, height: 704 } as DOMRect);
    vi.spyOn(document.querySelector('[data-listing-progress]')!, 'getBoundingClientRect')
      .mockReturnValue({ top: 64, bottom: 136, height: 72 } as DOMRect);
    vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({ top: 900, bottom: 1300, height: 400 } as DOMRect);
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('finds <main> as the scroller, and none on a page that scrolls itself', () => {
    expect(scrollContainerOf(section)).toBe(main);
    document.body.innerHTML = '<div><section id="s"></section></div>';
    expect(scrollContainerOf(document.getElementById('s')!)).toBeNull();
  });

  it('scrolls <main> so the section sits under the sticky bar, and leaves the window alone', () => {
    scrollToSection('photos');
    vi.advanceTimersByTime(500);
    expect(window.scrollTo).not.toHaveBeenCalled();
    // 200 (already scrolled) + 900 - 64 (main top) - 72 (bar) - 24 (gap)
    expect(main.scrollTo).toHaveBeenCalledWith({ top: 940, behavior: 'smooth' });
  });

  it('scrollFormTo puts the element at the asked offset below the container top', () => {
    scrollFormTo(section, 100);
    expect(main.scrollTo).toHaveBeenCalledWith({ top: 936, behavior: 'smooth' });
  });
});
