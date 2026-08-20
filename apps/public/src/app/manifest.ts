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
    background_color: '#F9FAFB',
    theme_color: '#EA580C',
    lang: 'az',
    icons: [
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-192-maskable.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
