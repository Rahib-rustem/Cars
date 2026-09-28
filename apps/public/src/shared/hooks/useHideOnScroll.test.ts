import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHideOnScroll } from './useHideOnScroll';

function setScrollY(y: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
  window.dispatchEvent(new Event('scroll'));
}

describe('useHideOnScroll', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts visible', () => {
    const { result } = renderHook(() => useHideOnScroll());
    expect(result.current).toBe(false);
  });

  it('hides once scrolled down past the threshold', () => {
    const { result } = renderHook(() => useHideOnScroll(8));
    act(() => setScrollY(100));
    expect(result.current).toBe(true);
  });

  it('reappears as soon as the direction reverses', () => {
    const { result } = renderHook(() => useHideOnScroll(8));
    act(() => setScrollY(200));
    expect(result.current).toBe(true);
    act(() => setScrollY(150));
    expect(result.current).toBe(false);
  });

  it('stays visible for a small jitter under the threshold', () => {
    const { result } = renderHook(() => useHideOnScroll(8));
    act(() => setScrollY(100));
    expect(result.current).toBe(true);
    act(() => setScrollY(103));
    // delta of 3 is under the threshold — direction shouldn't flip on noise
    expect(result.current).toBe(true);
  });

  it('is always visible near the top regardless of prior direction', () => {
    const { result } = renderHook(() => useHideOnScroll(8));
    act(() => setScrollY(300));
    expect(result.current).toBe(true);
    act(() => setScrollY(4));
    expect(result.current).toBe(false);
  });

  it('cleans up its scroll listener on unmount', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useHideOnScroll());
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
