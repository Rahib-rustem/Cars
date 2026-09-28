import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { SearchView } from './SearchView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/axtaris',
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const { suggest } = vi.hoisted(() => ({ suggest: vi.fn() }));
vi.mock('../services/searchApi', () => ({
  searchApi: { suggest },
}));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <SearchView />
    </I18nProvider>,
  );
}

describe('SearchView', () => {
  beforeEach(() => {
    suggest.mockReset();
    suggest.mockResolvedValue({ data: [] });
    // Reduced-motion branch — keeps the typewriter effect from scheduling timers
    // that outlive a test's render/unmount cycle.
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    });
  });

  it('focuses the search input on mount', () => {
    renderView();
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });

  it('does not query the backend for a single-character query', async () => {
    const user = userEvent.setup();
    renderView();

    await user.type(screen.getByRole('searchbox'), 'b');

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(suggest).not.toHaveBeenCalled();
  });

  it('debounces and shows real make/model suggestions once results come back', async () => {
    suggest.mockResolvedValue({
      data: [
        { makeName: 'Buick', modelName: null, label: 'Buick', path: '/elanlar/marka/buick', count: 2 },
        {
          makeName: 'Buick',
          modelName: 'Encore',
          label: 'Buick Encore',
          path: '/elanlar/marka/buick/encore',
          count: 1,
        },
      ],
    });
    const user = userEvent.setup();
    renderView();

    await user.type(screen.getByRole('searchbox'), 'buick');

    expect(await screen.findByText('Buick')).toBeInTheDocument();
    expect(screen.getByText('Buick Encore')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buick Encore/ })).toHaveAttribute(
      'href',
      '/elanlar/marka/buick/encore',
    );
    await waitFor(() => expect(suggest).toHaveBeenCalledTimes(1));
    expect(suggest).toHaveBeenCalledWith('buick');
  });

  it('shows an empty state when a real search finds nothing', async () => {
    suggest.mockResolvedValue({ data: [] });
    const user = userEvent.setup();
    renderView();

    await user.type(screen.getByRole('searchbox'), 'zzzzz');

    expect(await screen.findByText(az['search.empty'])).toBeInTheDocument();
  });

  it('does not show the empty state before a search has actually run', () => {
    renderView();
    expect(screen.queryByText(az['search.empty'])).not.toBeInTheDocument();
  });

  it('clears the query and hides results via the reset button', async () => {
    suggest.mockResolvedValue({
      data: [{ makeName: 'Kia', modelName: null, label: 'Kia', path: '/elanlar/marka/kia', count: 4 }],
    });
    const user = userEvent.setup();
    renderView();

    const input = screen.getByRole('searchbox');
    await user.type(input, 'kia');
    expect(await screen.findByText('Kia')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: az['action.reset'] }));

    expect(input).toHaveValue('');
    expect(screen.queryByText('Kia')).not.toBeInTheDocument();
    expect(input).toHaveFocus();
  });
});
