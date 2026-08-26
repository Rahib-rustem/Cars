import Link from 'next/link';
import type { SeoLandingEntry } from '@cars/types';
import { withLocale } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { seoApi } from '../services/seoApi';

/** Long tail is handled by the sitemap — the visible mesh stays scannable. */
const MAX_MODEL_LINKS = 30;

interface HubModelLinksProps {
  /** Make whose models are listed */
  makeSlug: string;
  makeName: string;
  /** Drop this model from the list — used on the model hub itself */
  excludeModelSlug?: string | null;
}

/**
 * Crawlable make → model mesh. Without it, model hubs are only reachable from a
 * listing's breadcrumb and the sitemap, which is exactly the orphan-hub pattern
 * docs/SEO_DEEP_DIVE.md §5.5 warns about. Counts come from ACTIVE listings only.
 */
export async function HubModelLinks({
  makeSlug,
  makeName,
  excludeModelSlug,
}: HubModelLinksProps) {
  const locale = await getLocale();
  const t = await getServerT(locale);

  let makeModels: SeoLandingEntry[];
  try {
    makeModels = await seoApi.getMakeModels(makeSlug);
  } catch (err) {
    // Hub pages must still render without the mesh — this block is additive.
    // Log server-side so a silently missing mesh is still traceable.
    console.error(`[seo-hubs] model mesh failed for make "${makeSlug}":`, err);
    return null;
  }

  // Backend orders by ACTIVE count desc, then model name.
  const models = makeModels
    .filter((m) => m.modelSlug !== excludeModelSlug)
    .slice(0, MAX_MODEL_LINKS);

  if (models.length === 0) return null;

  return (
    <section aria-labelledby="hub-model-links" className="mt-10 border-t border-gray-100 pt-6">
      <h2
        id="hub-model-links"
        className="text-xs font-semibold uppercase tracking-wide text-gray-500"
      >
        {t('seo.hub.modelsOfMake', { make: makeName })}
      </h2>
      <ul className="mt-3 flex list-none flex-wrap gap-x-3 gap-y-2 p-0">
        {models.map((model) => (
          <li key={model.path}>
            <Link
              href={withLocale(locale, model.path)}
              className="text-sm text-gray-600 transition-colors hover:text-primary-600"
            >
              {model.modelName}
              {/* Real text node — without it the accessible name collapses to
                  "C 2201 elan" instead of "C 220 · 1 elan". */}
              {' · '}
              <span className="text-gray-400 tabular-nums">
                {t('seo.hub.count', { count: String(model.count) })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
