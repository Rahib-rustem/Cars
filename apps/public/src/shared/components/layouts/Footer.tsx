import { getServerT } from '@/shared/i18n/getServerT';
import { PopularSeoHubs } from '@/modules/cars/components/PopularSeoHubs';
import { FooterChrome } from './FooterChrome';

export async function Footer() {
  const t = await getServerT();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <FooterChrome />
        <PopularSeoHubs />
        <div className="mt-10 border-t border-gray-100 pt-6 text-center text-sm text-gray-400">
          {t('footer.copyright', { year: String(year) })}
        </div>
      </div>
    </footer>
  );
}
