'use client';

import { useEffect, useRef, type RefObject } from 'react';

type RootRef = RefObject<HTMLElement | null>;

/**
 * Close a popover/dropdown when the user clicks outside the root(s) or presses Escape.
 * Uses capture-phase pointerdown so nested controls and portaled menus behave consistently.
 */
export function useDismissOnOutside(
  open: boolean,
  rootRef: RootRef | RootRef[],
  onDismiss: () => void,
): void {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const rootsRef = useRef(rootRef);
  rootsRef.current = rootRef;

  useEffect(() => {
    if (!open) return;

    function dismiss() {
      onDismissRef.current();
    }

    function isInside(target: Node): boolean {
      const roots = Array.isArray(rootsRef.current) ? rootsRef.current : [rootsRef.current];
      return roots.some((ref) => ref.current?.contains(target));
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target || isInside(target)) return;
      dismiss();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss();
    }

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
}
