'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * true once the viewport has scrolled down past `threshold` since the last
 * direction change; false again as soon as the user scrolls up, or whenever
 * they're within `threshold` of the top. rAF-throttled scroll listener, no
 * layout reads beyond `window.scrollY`.
 */
export function useHideOnScroll(threshold = 8): boolean {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    let ticking = false;

    function update() {
      const y = window.scrollY;
      const delta = y - lastY.current;
      if (y <= threshold) {
        setHidden(false);
      } else if (Math.abs(delta) > threshold) {
        setHidden(delta > 0);
      }
      lastY.current = y;
      ticking = false;
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);

  return hidden;
}
