// SmoothHeight transitions last 300ms; measure after they finish, including
// the frame used by ResizeObserver to start the transition.
let scrollTimer: number | undefined;
let scrollFrame: number | undefined;

/**
 * The element the form scrolls in: the nearest scrollable ancestor (the admin panel's `<main>`),
 * or `null` when the page itself scrolls (the site). Scrolling the window inside the admin shell
 * moved the whole shell — sidebar and top bar went off screen (FLOW §9 #15).
 *
 * @param el - An element inside the form.
 * @returns The scroll container, or `null` for the window.
 *
 * @example
 * scrollContainerOf(document.getElementById('listing-section-photos')!); // <main> in admin, null on the site
 */
export function scrollContainerOf(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowY } = window.getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

/**
 * Smooth-scroll the form's own scroller so `el` ends `offset` px below the scroller's top.
 *
 * @param el - The element to bring into view.
 * @param offset - Distance from the scroller's top edge, in px.
 * @returns Nothing.
 *
 * @example
 * scrollFormTo(document.getElementById('listing-section-photos')!, 120);
 */
export function scrollFormTo(el: Element, offset: number) {
  const box = scrollContainerOf(el);
  const rect = el.getBoundingClientRect();
  if (box) {
    const top = box.scrollTop + rect.top - box.getBoundingClientRect().top - offset;
    box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    return;
  }
  window.scrollTo({ top: Math.max(0, rect.top + window.scrollY - offset), behavior: 'smooth' });
}

/** The sticky progress bar's height inside a scroll container (it sits at the container's top). */
function stickyBarHeight(box: HTMLElement): number {
  const bar = box.querySelector('[data-listing-progress]');
  return bar ? bar.getBoundingClientRect().height : 0;
}

/**
 * Scroll helpers.
 * Soft scroll skips when already in view (cascade chip flow).
 * Forced scroll centers the section under the sticky progress bar (validation).
 * Works in the page's scroller: the window on the site, `<main>` in the admin panel.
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
      const box = scrollContainerOf(el);
      const boxTop = box ? box.getBoundingClientRect().top : 0;
      const rect = el.getBoundingClientRect();
      // window: sticky progress + page chrome; a container: its own top + the sticky bar + a gap
      const header = box ? boxTop + stickyBarHeight(box) + 24 : 160;
      const viewH = box ? box.getBoundingClientRect().bottom : window.innerHeight;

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
        const centerOffset = Math.max(header, boxTop + (viewH - boxTop - rect.height) / 2);
        scrollFormTo(el, centerOffset - boxTop);
        return;
      }

      scrollFormTo(el, header - boxTop);
    }, Math.max(delayMs, 400));
  });
}
