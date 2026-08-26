import Link from 'next/link';
import type { SeoLandingEntry } from '@cars/types';
import { withLocale } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { seoApi } from '../services/seoApi';

/** Long tail is handled by the sitemap — the visible mesh stays scannable. */
const MAX_YEAR_LINKS = 30;

interface HubYearLinksProps {
  makeSlug: string;
  modelSlug: string;
  modelName: string;
  /** Drop this year from the list — used on the year hub itself */
  excludeYear?: number | null;
}

/**
 * Crawlable model → year mesh. Without it, year hubs are only reachable from a
 * listing's breadcrumb and the sitemap, which is exactly the orphan-hub pattern
 * docs/SEO_DEEP_DIVE.md §5.5 warns about. Counts come from ACTIVE listings only.
 */
export async function HubYearLinks({
  makeSlug,
  modelSlug,
  modelName,
  excludeYear,
}: HubYearLinksProps) {
  const locale = await getLocale();
  const t = await getServerT(locale);

  let modelYears: SeoLandingEntry[];
  try {
    modelYears = await seoApi.getModelYears(makeSlug, modelSlug);
  } catch (err) {
    // Hub pages must still render without the mesh — this block is additive.
    // Log server-side so a silently missing mesh is still traceable.
    console.error(`[seo-hubs] year mesh failed for model "${makeSlug}/${modelSlug}":`, err);
    return null;
  }

  // Backend orders by year desc.
  const years = modelYears
    .filter((y) => y.year !== excludeYear)
    .slice(0, MAX_YEAR_LINKS);

  if (years.length === 0) return null;

  return (
    <section aria-labelledby="hub-year-links" className="mt-10 border-t border-gray-100 pt-6">
      <h2
        id="hub-year-links"
        className="text-xs font-semibold uppercase tracking-wide text-gray-500"
      >
        {t('seo.hub.yearsOfModel', { model: modelName })}
      </h2>
      <ul className="mt-3 flex list-none flex-wrap gap-x-3 gap-y-2 p-0">
        {years.map((year) => (
          <li key={year.path}>
            <Link
              href={withLocale(locale, year.path)}
              className="text-sm text-gray-600 transition-colors hover:text-primary-600"
            >
              {year.year}
              {/* Real text node — without it the accessible name collapses to
                  "20091 elan" instead of "2009 · 1 elan". */}
              {' · '}
              <span className="text-gray-400 tabular-nums">
                {t('seo.hub.count', { count: String(year.count) })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
