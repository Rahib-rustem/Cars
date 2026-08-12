import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoginRedirect } from './useLoginRedirect';

const { getRedirect } = vi.hoisted(() => ({ getRedirect: vi.fn() }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: getRedirect }),
}));

describe('useLoginRedirect', () => {
  beforeEach(() => getRedirect.mockReset());

  it('keeps a valid internal destination', () => {
    getRedirect.mockReturnValue('/account/inquiries?tab=open');
    const { result } = renderHook(() => useLoginRedirect('/fallback'));
    expect(result.current).toBe('/account/inquiries?tab=open');
  });

  it.each([
    'https://evil.example/steal',
    '//evil.example/steal',
    '%2F%2Fevil.example/steal',
    '\\\\evil.example\\steal',
  ])('rejects an unsafe redirect: %s', (redirect) => {
    getRedirect.mockReturnValue(redirect);
    const { result } = renderHook(() => useLoginRedirect('/fallback'));
    expect(result.current).toBe('/fallback');
  });
});
