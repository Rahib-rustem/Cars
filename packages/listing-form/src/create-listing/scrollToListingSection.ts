// SmoothHeight transitions last 300ms; measure after they finish, including
// the frame used by ResizeObserver to start the transition.
let scrollTimer: number | undefined;
let scrollFrame: number | undefined;

/**
 * Scroll helpers.
 * Soft scroll skips when already in view (cascade chip flow).
 * Forced scroll centers the section under the sticky progress bar (validation).
 */
export function scrollToSection(
  id: string,
  delayMs = 140,
  options: { force?: boolean; align?: 'start' | 'center' } = {},
) {
  const { force = false, align = 'start' } = options;
  if (scrollTimer !== undefined) window.clearTimeout(scrollTimer);
  if (scrollFrame !== undefined) window.cancelAnimationFrame(scrollFrame);
  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = undefined;
    scrollTimer = window.setTimeout(() => {
      const field = document.getElementById(`listing-section-${id}`);
      if (!field) return;
      // Market's anchor is inside the card body; include its header in view.
      const el = id === 'market' ? field.closest('[data-listing-group]') ?? field : field;
      const rect = el.getBoundingClientRect();
      const header = 160; // sticky progress + page chrome
      const viewH = window.innerHeight;

      if (!force) {
        const bottomPad = 32;
        const comfortable =
          rect.top >= header
          && rect.bottom <= viewH - bottomPad
          && rect.top < viewH * 0.55;
        if (comfortable) return;
        if (rect.top >= header && rect.top <= viewH * 0.65) return;
      }

      if (align === 'center' || force) {
        const centerOffset = Math.max(header, (viewH - rect.height) / 2);
        const top = rect.top + window.scrollY - centerOffset;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        return;
      }

      const top = rect.top + window.scrollY - header;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }, Math.max(delayMs, 400));
  });
}
