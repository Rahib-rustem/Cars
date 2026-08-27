import type { ComponentProps } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';

const TRAIL: BreadcrumbItem[] = [
  { label: 'Ana səhifə', href: '/' },
  { label: 'Elanlar', href: '/elanlar' },
  { label: 'BMW', href: '/elanlar/marka/bmw' },
  { label: '320', href: '/elanlar/marka/bmw/320' },
];

const scrollWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
const clientWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');

/** jsdom never lays anything out, so scrollWidth/clientWidth are always 0 — stub them
 * to simulate a trail that does (or doesn't) overflow its container. */
function mockOverflow(scrollWidth: number, clientWidth: number) {
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: clientWidth });
}

function mockMatchMedia(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  vi.restoreAllMocks();
  if (scrollWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scrollWidthDescriptor);
  if (clientWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidthDescriptor);
});

describe('Breadcrumbs', () => {
  it('marks the last crumb as the current page and leaves it unlinked', () => {
    const { container } = render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" />);

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Ana səhifə',
      'Elanlar',
      'BMW',
    ]);
    expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('320');
  });

  /**
   * Listing detail pages end the trail on the model hub rather than the listing, so every
   * crumb must stay crawlable and nothing may claim to be the current page.
   */
  it('keeps the last crumb a link and drops aria-current when it is not the current page', () => {
    const { container } = render(
      <Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" lastIsCurrent={false} />,
    );

    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(screen.getByRole('link', { name: '320' })).toHaveAttribute(
      'href',
      '/elanlar/marka/bmw/320',
    );
    expect(container.querySelector('[aria-current]')).toBeNull();
  });

  it('renders a crumb without an href as plain text', () => {
    render(
      <Breadcrumbs
        items={[{ label: 'Ana səhifə', href: '/' }, { label: 'Arxiv' }, { label: 'BMW', href: '/bmw' }]}
        ariaLabel="Breadcrumb"
        lastIsCurrent={false}
      />,
    );

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['Ana səhifə', 'BMW']);
    expect(screen.getByText('Arxiv')).toBeInTheDocument();
  });

  it('renders nothing when there are no items', () => {
    const { container } = render(<Breadcrumbs items={[]} ariaLabel="Breadcrumb" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('names the nav landmark and keeps the home icon out of the accessible name', () => {
    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" />);

    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ana səhifə' })).toBeInTheDocument();
  });

  /** Catalog trails start at "Avtomobillər", where a house glyph would be misleading. */
  it('drops the home icon when the trail does not start at the homepage', () => {
    const { rerender } = render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" />);
    expect(screen.getByRole('link', { name: 'Ana səhifə' }).querySelector('svg')).not.toBeNull();

    rerender(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" showHomeIcon={false} />);
    expect(screen.getByRole('link', { name: 'Ana səhifə' }).querySelector('svg')).toBeNull();
  });

  it('routes links through a custom link component', () => {
    function NextLink({ href, children, ...rest }: ComponentProps<'a'>) {
      return (
        <a href={href} data-router="next" {...rest}>
          {children}
        </a>
      );
    }

    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" linkComponent={NextLink} />);

    expect(screen.getByRole('link', { name: 'Elanlar' })).toHaveAttribute('data-router', 'next');
  });

  /**
   * Wrapping to a second line, or scrolling, both read as broken on a narrow phone screen
   * next to a sibling on the same row (e.g. the listing ID chip). Collapsing to
   * first…last-two behind a "…" button is the established mobile pattern instead.
   */
  it('collapses to first…last-two crumbs when the trail overflows on a mobile viewport', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" lastIsCurrent={false} />);

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['Ana səhifə', 'BMW', '320']);
    expect(screen.queryByText('Elanlar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /show full path/i })).toBeInTheDocument();
  });

  it('reveals the full trail once the collapse button is clicked', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" lastIsCurrent={false} />);
    fireEvent.click(screen.getByRole('button', { name: /show full path/i }));

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Ana səhifə',
      'Elanlar',
      'BMW',
      '320',
    ]);
    expect(screen.queryByRole('button', { name: /show full path/i })).not.toBeInTheDocument();
  });

  /** Laptop/desktop must never engage the collapse, even if a trail were ever measured
   * as overflowing there — collapsing is a mobile-only affordance. */
  it('does not collapse on a non-mobile viewport even if the trail overflows', () => {
    mockMatchMedia(false);
    mockOverflow(1000, 300);

    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" lastIsCurrent={false} />);

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Ana səhifə',
      'Elanlar',
      'BMW',
      '320',
    ]);
    expect(screen.queryByRole('button', { name: /show full path/i })).not.toBeInTheDocument();
  });

  it('does not collapse on mobile when the trail already fits', () => {
    mockMatchMedia(true);
    mockOverflow(300, 300);

    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" lastIsCurrent={false} />);

    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(screen.queryByRole('button', { name: /show full path/i })).not.toBeInTheDocument();
  });
});
