import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';

const TRAIL: BreadcrumbItem[] = [
  { label: 'Ana səhifə', href: '/' },
  { label: 'Elanlar', href: '/elanlar' },
  { label: 'BMW', href: '/elanlar/marka/bmw' },
  { label: '320', href: '/elanlar/marka/bmw/320' },
];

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
});
