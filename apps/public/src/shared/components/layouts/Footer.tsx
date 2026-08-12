import { Suspense } from 'react';
import { getServerT } from '@/shared/i18n/getServerT';
import { PopularSeoHubs } from '@/modules/cars/components/PopularSeoHubs';
import { FooterChrome } from './FooterChrome';

/** SEO hub mesh — streamed; must never block navbar / main shell. */
async function FooterSeoHubs() {
  return <PopularSeoHubs />;
}

export async function Footer() {
  const t = await getServerT();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
        <FooterChrome />
        <Suspense fallback={null}>
          <FooterSeoHubs />
        </Suspense>
        <div className="mt-10 border-t border-gray-100 pt-6 text-center text-sm text-gray-500">
          {t('footer.copyright', { year: String(year) })}
        </div>
      </div>
    </footer>
  );
}
