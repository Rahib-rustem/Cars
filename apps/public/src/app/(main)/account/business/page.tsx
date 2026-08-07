'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { AccountShell } from '@/modules/account/components/AccountShell';
import { BusinessApplicationView } from '@/modules/dashboard/views/BusinessApplicationView';
import { AccountFormSkeleton } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

function BusinessTab() {
  const { t } = useI18n();
  return (
    <AccountShell title={t('business.title')} subtitle={t('business.subtitle')}>
      <BusinessApplicationView embedded />
    </AccountShell>
  );
}

export default function AccountBusinessPage() {
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']} fallback={<AccountFormSkeleton />}>
      <BusinessTab />
    </AuthGuard>
  );
}
