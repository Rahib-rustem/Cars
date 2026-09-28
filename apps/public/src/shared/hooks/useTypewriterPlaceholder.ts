import { useEffect, useState } from 'react';

const TYPE_SPEED_MS = 55;
const DELETE_SPEED_MS = 30;
const HOLD_MS = 1400;
const PAUSE_BETWEEN_MS = 400;

/** Cycles through `examples`, typing each one out character-by-character then deleting it —
 * a lightweight "guide" so a first-time visitor sees real, working search queries instead of
 * a static "Search..." placeholder. Pure CSS/JS animation, no AI involved. Respects
 * prefers-reduced-motion by just showing the first example, unanimated. */
export function useTypewriterPlaceholder(examples: string[]): string {
  const [text, setText] = useState('');

  useEffect(() => {
    if (examples.length === 0) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setText(examples[0]);
      return;
    }

    let exampleIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    function tick() {
      const current = examples[exampleIndex];
      if (!deleting) {
        charIndex += 1;
        setText(current.slice(0, charIndex));
        if (charIndex === current.length) {
          deleting = true;
          timeoutId = setTimeout(tick, HOLD_MS);
          return;
        }
        timeoutId = setTimeout(tick, TYPE_SPEED_MS);
      } else {
        charIndex -= 1;
        setText(current.slice(0, charIndex));
        if (charIndex === 0) {
          deleting = false;
          exampleIndex = (exampleIndex + 1) % examples.length;
          timeoutId = setTimeout(tick, PAUSE_BETWEEN_MS);
          return;
        }
        timeoutId = setTimeout(tick, DELETE_SPEED_MS);
      }
    }

    timeoutId = setTimeout(tick, PAUSE_BETWEEN_MS);
    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- examples is a fixed literal array from the caller
  }, []);

  return text;
}
