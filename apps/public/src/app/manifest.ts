import type { MetadataRoute } from 'next';
import { SITE_NAME } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getServerT();
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: t('home.meta.description'),
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#F97316',
    lang: 'az',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
