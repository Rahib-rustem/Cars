'use client';

import { useEffect, useRef } from 'react';

/** Calls onAdvance on blur when valid. Resets when `active` becomes true. */
export function useAdvanceOnBlur(valid: boolean, onAdvance: () => void, active: boolean) {
  const advanced = useRef(false);

  useEffect(() => {
    if (active) advanced.current = false;
  }, [active]);

  function onBlur() {
    if (valid && !advanced.current) {
      advanced.current = true;
      onAdvance();
    }
  }

  return { onBlur };
}
