import Link from 'next/link';
import { getServerT } from '@/shared/i18n/getServerT';
import { seoApi } from '../services/seoApi';

/** Crawlable make / model / city mesh for footer SEO. */
export async function PopularSeoHubs() {
  const t = await getServerT();
  let hubs;
  try {
    hubs = await seoApi.getPopularHubs();
  } catch {
    return null;
  }

  const models = hubs.popularModels ?? [];
  if (
    hubs.popularMakes.length === 0 &&
    models.length === 0 &&
    hubs.popularCities.length === 0
  ) {
    return null;
  }

  return (
    <div className="mt-10 grid gap-8 border-t border-gray-100 pt-8 sm:grid-cols-2 lg:grid-cols-3">
      {hubs.popularMakes.length > 0 && (
        <section aria-labelledby="seo-popular-makes">
          <h2 id="seo-popular-makes" className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            {t('seo.hub.popularMakes')}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
            {hubs.popularMakes.map((entry) => (
              <li key={entry.path}>
                <Link
                  href={entry.path}
                  className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                >
                  {entry.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {models.length > 0 && (
        <section aria-labelledby="seo-popular-models">
          <h2 id="seo-popular-models" className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            {t('seo.hub.popularModels')}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
            {models.map((entry) => (
              <li key={entry.path}>
                <Link
                  href={entry.path}
                  className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                >
                  {entry.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {hubs.popularCities.length > 0 && (
        <section aria-labelledby="seo-popular-cities">
          <h2 id="seo-popular-cities" className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            {t('seo.hub.popularCities')}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
            {hubs.popularCities.map((entry) => (
              <li key={entry.path}>
                <Link
                  href={entry.path}
                  className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                >
                  {entry.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
