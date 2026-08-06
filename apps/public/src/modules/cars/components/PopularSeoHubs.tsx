import Link from 'next/link';
import { withLocale } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { seoApi } from '../services/seoApi';

/** Crawlable make mesh for footer SEO. */
export async function PopularSeoHubs() {
  const locale = await getLocale();
  const t = await getServerT(locale);
  let hubs;
  try {
    hubs = await seoApi.getPopularHubs();
  } catch {
    return null;
  }

  if (hubs.popularMakes.length === 0) {
    return null;
  }

  return (
    <div className="mt-10 border-t border-gray-100 pt-8">
      <section aria-labelledby="seo-popular-makes">
        <h2 id="seo-popular-makes" className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t('seo.hub.popularMakes')}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
          {hubs.popularMakes.map((entry) => (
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
    </div>
  );
}
