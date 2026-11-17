import type { Metadata } from 'next';
import { getServerT } from '@/shared/i18n/getServerT';

// Shown by the service worker (public/sw.js) only when a page cannot be fetched at all. It holds
// no listing data and is never indexed.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t('pwa.offline.title'), robots: { index: false, follow: false } };
}

export default async function OfflinePage() {
  const t = await getServerT();
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-gray-50 px-4 py-16">
      <div className="max-w-md text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- precached icon, must load offline */}
        <img src="/favicon.svg" alt="" width={64} height={64} className="mx-auto mb-6 rounded-2xl" />
        <h1 className="text-2xl font-bold text-gray-900">{t('pwa.offline.title')}</h1>
        <p className="mt-3 text-gray-600">{t('pwa.offline.body')}</p>
        {/* a plain link back to this same address: works offline with no script loaded */}
        <a
          href=""
          className="mt-6 inline-block rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          {t('pwa.offline.retry')}
        </a>
      </div>
    </main>
  );
}
