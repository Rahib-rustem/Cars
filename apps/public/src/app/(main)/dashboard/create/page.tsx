import type { Metadata } from 'next';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { CreateListingView } from '@/modules/dashboard/views/CreateListingView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('listing.create.title'),
  robots: { index: false, follow: false },
};
}

export default async function CreateListingPage() {
  const t = await getServerT();
  return (
    <div className="mx-auto max-w-2xl">
      <Breadcrumbs className="mb-3" ariaLabel={t('nav.breadcrumb')} jsonLd={false}
        items={[{ label: t('nav.home'), href: '/' }, { label: t('listing.create.title') }]} />
      <CreateListingView successPath="/dashboard/listings" />
    </div>
  );
}
