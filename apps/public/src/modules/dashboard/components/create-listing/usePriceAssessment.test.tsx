import { act, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';
import {
  PRICE_ASSESSMENT_DEBOUNCE_MS,
  PriceOutlierWarning,
  usePriceAssessment,
  type PriceAssessment,
} from './usePriceAssessment';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

let sessionReady = true;
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ isSessionReady: sessionReady }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));
import { apiClient } from '@/shared/libs/api';

const filled: ListingFormState = {
  ...EMPTY_FORM,
  make: 'Hyundai',
  model: 'Palisade',
  year: '2022',
  price: '9000',
  priceCurrency: 'AZN',
  mileage: '40000',
  location: 'Bakı',
};

const outlier: PriceAssessment = {
  available: true, outlier: true, lowerBound: 60000, upperBound: 90000, currency: 'AZN',
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider initialDictionary={az}>{children}</I18nProvider>
);

describe('usePriceAssessment', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionReady = true;
    vi.mocked(apiClient.post).mockReset().mockResolvedValue({ data: outlier } as never);
  });
  afterEach(() => vi.useRealTimers());

  it('asks the server once the form has make, model, year and a price — after the debounce', async () => {
    const { result } = renderHook(() => usePriceAssessment(filled));
    expect(apiClient.post).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(PRICE_ASSESSMENT_DEBOUNCE_MS);
    });
    expect(apiClient.post).toHaveBeenCalledWith('/cars/price-assessment', expect.objectContaining({
      make: 'Hyundai', model: 'Palisade', year: 2022, price: 9000, priceCurrency: 'AZN',
      condition: 'USED', location: 'Bakı',
    }));
    expect(result.current).toEqual(outlier);
  });

  it('a guest filling the create form sends nothing — the endpoint needs a session and a 401 must not throw them to /login (MEDIA-X-001)', async () => {
    sessionReady = false;
    const { result } = renderHook(() => usePriceAssessment(filled));
    await act(async () => {
      vi.advanceTimersByTime(PRICE_ASSESSMENT_DEBOUNCE_MS * 2);
    });
    expect(apiClient.post).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it('does not ask without a price', async () => {
    renderHook(() => usePriceAssessment({ ...filled, price: '' }));
    await act(async () => {
      vi.advanceTimersByTime(PRICE_ASSESSMENT_DEBOUNCE_MS * 2);
    });
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('a failing check shows nothing — the price is never blocked', async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error('401'));
    const { result } = renderHook(() => usePriceAssessment(filled));
    await act(async () => {
      vi.advanceTimersByTime(PRICE_ASSESSMENT_DEBOUNCE_MS);
    });
    expect(result.current).toBeNull();
  });
});

describe('PriceOutlierWarning', () => {
  it('shows the comparable range for an outlier', () => {
    render(<PriceOutlierWarning assessment={outlier} />, { wrapper });
    expect(screen.getByText(/aralığından kənardadır/)).toBeInTheDocument();
  });

  it('shows nothing for a normal price or an unavailable check', () => {
    const { container } = render(
      <>
        <PriceOutlierWarning assessment={{ ...outlier, outlier: false }} />
        <PriceOutlierWarning assessment={{ ...outlier, available: false }} />
        <PriceOutlierWarning assessment={null} />
      </>,
      { wrapper },
    );
    expect(container).toBeEmptyDOMElement();
  });
});
