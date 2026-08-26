import Link from 'next/link';
import { withLocale } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { seoApi } from '../services/seoApi';

/** Crawlable make / model / city mesh for footer SEO. */
export async function PopularSeoHubs() {
  const locale = await getLocale();
  const t = await getServerT(locale);
  let hubs;
  try {
    hubs = await seoApi.getPopularHubs();
  } catch (err) {
    console.error('[seo-hubs] popular hub mesh failed:', err);
    return null;
  }

  // `/api/seo/hubs` returns models and cities alongside makes; all three are
  // rendered so those hubs are reachable without the sitemap.
  const groups = [
    { id: 'makes', heading: t('seo.hub.popularMakes'), entries: hubs.popularMakes ?? [] },
    { id: 'models', heading: t('seo.hub.popularModels'), entries: hubs.popularModels ?? [] },
    { id: 'cities', heading: t('seo.hub.popularCities'), entries: hubs.popularCities ?? [] },
  ].filter((group) => group.entries.length > 0);

  if (groups.length === 0) {
    return null;
  }

  return (
    <div className="mt-10 space-y-6 border-t border-gray-100 pt-8">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`seo-popular-${group.id}`}>
          <h2
            id={`seo-popular-${group.id}`}
            className="text-xs font-semibold uppercase tracking-wide text-gray-500"
          >
            {group.heading}
          </h2>
          <ul className="mt-3 flex list-none flex-wrap gap-x-3 gap-y-2 p-0">
            {group.entries.map((entry) => (
              <li key={entry.path}>
                <Link
                  href={withLocale(locale, entry.path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                >
                  {entry.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
