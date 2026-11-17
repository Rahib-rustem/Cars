import type { MetadataRoute } from 'next';
import {
  PATH_CATALOG,
  PATH_CUSTOMS_CALCULATOR,
  PATH_LISTING_CREATE,
  PATH_SHOWROOMS,
  SITE_NAME,
  SITE_THEME_COLOR,
} from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';

/**
 * Web app manifest — what makes the site installable (docs/PWA.md). Before 2026-11-17 it had no
 * `id`/`scope`, listed the 180 px apple icon as an app icon, no maskable art of its own and no
 * service worker behind it, so browsers never offered «Install».
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getServerT();
  const shortcutIcon = [{ src: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' }];
  return {
    id: '/',
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: t('home.meta.description'),
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    background_color: SITE_THEME_COLOR,
    theme_color: SITE_THEME_COLOR,
    lang: 'az',
    dir: 'ltr',
    categories: ['shopping', 'business'],
    prefer_related_applications: false,
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/favicon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/favicon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: t('pwa.shortcut.post'), url: PATH_LISTING_CREATE, icons: shortcutIcon },
      { name: t('pwa.shortcut.catalog'), url: PATH_CATALOG, icons: shortcutIcon },
      { name: t('pwa.shortcut.showrooms'), url: PATH_SHOWROOMS, icons: shortcutIcon },
      { name: t('pwa.shortcut.customs'), url: PATH_CUSTOMS_CALCULATOR, icons: shortcutIcon },
    ],
  };
}
