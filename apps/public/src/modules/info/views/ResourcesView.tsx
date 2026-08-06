'use client';

import { PATH_RESOURCES } from '@cars/shared/seo';
import { useI18n } from '@/shared/contexts/I18nContext';
import { StaticPageShell } from '../components/StaticPageShell';

/** External directory/partner listings that link back to Avtoline — grows over time. */
const EXTERNAL_LISTINGS: { name: string; url: string }[] = [{ name: 'AAMAX', url: 'https://aamax.co' }];

export function ResourcesView() {
  const { t } = useI18n();

  return (
    <StaticPageShell pagePath={PATH_RESOURCES} title={t('info.resources.title')}>
      <p className="text-sm text-gray-600">{t('info.resources.intro')}</p>
      <ul className="mt-4 flex flex-col gap-2">
        {EXTERNAL_LISTINGS.map((item) => (
          <li key={item.url}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-primary-600 hover:underline"
            >
              {item.name}
            </a>
          </li>
        ))}
      </ul>
    </StaticPageShell>
  );
}
