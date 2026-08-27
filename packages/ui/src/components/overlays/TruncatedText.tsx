'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../Button';
import { cn } from '../../cn';
import { useDismissOnOutside } from '../../hooks/useDismissOnOutside';

export interface TruncatedTextProps {
  text: string;
  /** Accessible name for the expand control — only used when the value is truncated. */
  expandLabel: string;
  className?: string;
}

/**
 * Single-line truncated text. When the value actually overflows, clicking it
 * opens a small tooltip with the full string (needed on touch, where hover
 * does not exist). Short values stay inert text.
 */
export function TruncatedText({ text, expandLabel, className }: TruncatedTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);
  const [open, setOpen] = useState(false);
  const [flip, setFlip] = useState(false);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const measure = () => {
      setTruncated(el.scrollWidth > el.clientWidth + 1);
    };
    measure();
    const raf = requestAnimationFrame(measure);
    void document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [text]);

  useLayoutEffect(() => {
    if (!open) {
      setFlip(false);
      return;
    }
    const tip = tipRef.current;
    if (!tip) return;
    setFlip(tip.getBoundingClientRect().right > window.innerWidth - 8);
  }, [open, text]);

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  return (
    <span ref={rootRef} className="relative block min-w-0 overflow-visible">
      <span ref={textRef} className={cn('block min-w-0 truncate', className)}>
        {text}
      </span>
      {truncated ? (
        <Button
          type="button"
          variant="ghost"
          size="auto"
          aria-expanded={open}
          aria-label={expandLabel}
          onClick={() => setOpen((v) => !v)}
          className="absolute inset-0 h-full w-full rounded-none p-0 hover:bg-transparent active:bg-transparent"
        />
      ) : null}
      {open ? (
        <span
          ref={tipRef}
          role="tooltip"
          className={cn(
            'absolute top-full z-50 mt-1 w-max max-w-[min(16rem,calc(100vw-1.5rem))] whitespace-normal break-words rounded-md bg-slate-900 px-2 py-1.5 text-left text-[11px] font-medium leading-snug text-white shadow-lg',
            flip ? 'right-0 left-auto' : 'left-0',
          )}
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
