import Link from 'next/link';
import {
  Breadcrumbs as UiBreadcrumbs,
  type BreadcrumbItem as UiBreadcrumbItem,
} from '@cars/ui/components';
import { breadcrumbSchema } from '@cars/shared/seo';
import { JsonLd } from '@/shared/components/seo/JsonLd';

export type BreadcrumbItem = UiBreadcrumbItem;

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  /** Accessible nav label (i18n `nav.breadcrumb`) */
  ariaLabel: string;
  className?: string;
  /** Emit Schema.org BreadcrumbList (default true when ≥2 items) */
  jsonLd?: boolean;
  showHomeIcon?: boolean;
  /** False when the trail ends on a parent hub rather than the current page. */
  lastIsCurrent?: boolean;
  /**
   * Accessible label for the mobile "…" collapse button (i18n `nav.breadcrumbMore`).
   * A prop, not fetched here — this wrapper is imported directly by a Client Component
   * (StaticPageShell), and pulling server-only `getServerT`/`next/headers` in here would
   * break that boundary. Callers already hold their own `t`.
   */
  moreLabel?: string;
}

/** Next.js-aware breadcrumbs + optional JSON-LD for public SEO pages. */
export function Breadcrumbs({
  items,
  ariaLabel,
  className,
  jsonLd = true,
  showHomeIcon = true,
  lastIsCurrent = true,
  moreLabel,
}: BreadcrumbsProps) {
  if (items.length === 0) return null;

  const schemaItems = items
    .filter((item): item is BreadcrumbItem & { href: string } => Boolean(item.href))
    .map((item) => ({ name: item.label, path: item.href }));

  return (
    <>
      {jsonLd && schemaItems.length >= 2 ? (
        <JsonLd data={breadcrumbSchema(schemaItems)} />
      ) : null}
      <UiBreadcrumbs
        items={items}
        ariaLabel={ariaLabel}
        className={className}
        linkComponent={Link}
        showHomeIcon={showHomeIcon}
        lastIsCurrent={lastIsCurrent}
        moreLabel={moreLabel}
      />
    </>
  );
}
