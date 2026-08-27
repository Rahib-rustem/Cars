import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  vi.unstubAllGlobals();
  if (scrollWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scrollWidthDescriptor);
  if (clientWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidthDescriptor);
});

beforeEach(() => {
  // Default to the desktop query result so tests that expect the full trail
  // still pass. Mobile cases call mockMatchMedia(true) themselves.
  mockMatchMedia(false);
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
    const visibleList = screen.getByRole('navigation').querySelector('ol:not([aria-hidden])');
    expect(visibleList).toHaveTextContent('Arxiv');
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
   * Year stays in full. The longer of make/model shrinks into leftover space;
   * tapping that truncated control swaps which of the two is given the room.
   * Catalog may shrink only after that swap, to make room for the revealed word.
   */
  it('truncates the longer of make/model on mobile and keeps catalog + year', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    const longTrail: BreadcrumbItem[] = [
      { label: 'Avtomobillər', href: '/elanlar' },
      { label: 'Ford', href: '/elanlar/marka/ford' },
      { label: 'Fusion (North America)', href: '/elanlar/marka/ford/fusion-north-america' },
      { label: '2014', href: '/elanlar/marka/ford/fusion-north-america/2014' },
    ];
    render(<Breadcrumbs items={longTrail} ariaLabel="Breadcrumb" lastIsCurrent={false} />);

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Avtomobillər',
      'Ford',
      '2014',
    ]);
    const truncated = screen.getByRole('button', { name: /hidden breadcrumbs/i });
    expect(truncated).toHaveTextContent('Fusion (North America)');
    expect(truncated.closest('li')).toHaveClass('flex-1');
  });

  it('swaps make and model when the truncated crumb is pressed, without hiding catalog or year', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    const longTrail: BreadcrumbItem[] = [
      { label: 'Avtomobillər', href: '/elanlar' },
      { label: 'Ford', href: '/elanlar/marka/ford' },
      { label: 'Fusion (North America)', href: '/elanlar/marka/ford/fusion-north-america' },
      { label: '2014', href: '/elanlar/marka/ford/fusion-north-america/2014' },
    ];
    render(<Breadcrumbs items={longTrail} ariaLabel="Breadcrumb" lastIsCurrent={false} />);
    fireEvent.click(screen.getByRole('button', { name: /hidden breadcrumbs/i }));

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Avtomobillər',
      'Fusion (North America)',
      '2014',
    ]);
    expect(screen.getByRole('button', { name: /hidden breadcrumbs/i })).toHaveTextContent('Ford');
    const revealed = screen.getByRole('link', { name: 'Fusion (North America)' }).closest('li');
    expect(revealed).toHaveClass('max-w-max');
    expect(revealed).not.toHaveClass('flex-1');
    expect(screen.getByRole('link', { name: 'Avtomobillər' }).closest('li')).toHaveClass(
      'shrink-[4]',
    );
    expect(screen.getByRole('button', { name: /hidden breadcrumbs/i }).closest('li')).not.toHaveClass(
      'flex-1',
    );
  });

  it('truncates a long make by default, then gives it natural width when tapped', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    const longMakeTrail: BreadcrumbItem[] = [
      { label: 'Avtomobillər', href: '/elanlar' },
      { label: 'Mercedes-Benz', href: '/elanlar/marka/mercedes-benz' },
      { label: 'C 200', href: '/elanlar/marka/mercedes-benz/c-200' },
      { label: '2019', href: '/elanlar/marka/mercedes-benz/c-200/2019' },
    ];
    render(<Breadcrumbs items={longMakeTrail} ariaLabel="Breadcrumb" lastIsCurrent={false} />);

    const truncated = screen.getByRole('button', { name: /hidden breadcrumbs/i });
    expect(truncated).toHaveTextContent('Mercedes-Benz');
    expect(truncated.closest('li')).toHaveClass('flex-1');
    expect(screen.getByRole('link', { name: 'Avtomobillər' }).closest('li')).not.toHaveClass(
      'shrink-[4]',
    );

    fireEvent.click(truncated);

    expect(screen.getByRole('link', { name: 'Mercedes-Benz' }).closest('li')).toHaveClass(
      'max-w-max',
    );
    expect(screen.getByRole('link', { name: 'Mercedes-Benz' }).closest('li')).not.toHaveClass(
      'flex-1',
    );
    expect(screen.getByRole('link', { name: 'Avtomobillər' }).closest('li')).toHaveClass(
      'shrink-[4]',
    );
    expect(screen.getByRole('button', { name: /hidden breadcrumbs/i })).toHaveTextContent('C 200');
  });

  it('does not collapse a three-crumb trail on mobile when it already fits', () => {
    mockMatchMedia(true);
    mockOverflow(300, 300);

    render(
      <Breadcrumbs
        items={TRAIL.slice(0, 3)}
        ariaLabel="Breadcrumb"
        lastIsCurrent={false}
      />,
    );

    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /hidden breadcrumbs/i })).not.toBeInTheDocument();
  });

  it('keeps the last crumb and lets the middle shrink when a three-crumb trail overflows', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    render(
      <Breadcrumbs
        items={TRAIL.slice(0, 3)}
        ariaLabel="Breadcrumb"
        lastIsCurrent={false}
      />,
    );

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Ana səhifə',
      'Elanlar',
      'BMW',
    ]);
    expect(screen.getByRole('link', { name: 'Elanlar' }).closest('li')).toHaveClass('flex-1');
    expect(screen.queryByRole('button', { name: /hidden breadcrumbs/i })).not.toBeInTheDocument();
  });

  it('does not collapse a four-crumb trail on mobile when the full path already fits', () => {
    mockMatchMedia(true);
    mockOverflow(300, 300);

    render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" lastIsCurrent={false} />);

    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Ana səhifə',
      'Elanlar',
      'BMW',
      '320',
    ]);
    expect(screen.queryByRole('button', { name: /hidden breadcrumbs/i })).not.toBeInTheDocument();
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
    expect(screen.queryByRole('button', { name: /hidden breadcrumbs/i })).not.toBeInTheDocument();
  });

  it('re-measures when the trail changes so a short path is not left collapsed', () => {
    mockMatchMedia(true);
    mockOverflow(1000, 300);

    const longTrail: BreadcrumbItem[] = [
      { label: 'Avtomobillər', href: '/elanlar' },
      { label: 'Ford', href: '/elanlar/marka/ford' },
      { label: 'Fusion (North America)', href: '/elanlar/marka/ford/fusion-north-america' },
      { label: '2014', href: '/elanlar/marka/ford/fusion-north-america/2014' },
    ];
    const { rerender } = render(
      <Breadcrumbs items={longTrail} ariaLabel="Breadcrumb" lastIsCurrent={false} />,
    );
    expect(screen.getByRole('button', { name: /hidden breadcrumbs/i })).toBeInTheDocument();

    mockOverflow(300, 300);
    rerender(
      <Breadcrumbs
        items={TRAIL.slice(0, 3)}
        ariaLabel="Breadcrumb"
        lastIsCurrent={false}
      />,
    );

    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /hidden breadcrumbs/i })).not.toBeInTheDocument();
  });

  it('renders chevrons dark enough to read on a light background, with side spacing', () => {
    const { container } = render(<Breadcrumbs items={TRAIL} ariaLabel="Breadcrumb" />);
    const chevrons = Array.from(container.querySelectorAll('ol span[aria-hidden]')).filter(
      (el) => el.textContent === '›',
    );
    expect(chevrons.length).toBeGreaterThan(0);
    expect(chevrons[0]).toHaveClass('mx-1.5', 'text-gray-800', 'font-semibold');
  });
});
