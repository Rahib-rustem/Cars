'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { AccountShell } from '@/modules/account/components/AccountShell';
import { BusinessApplicationView } from '@/modules/dashboard/views/BusinessApplicationView';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function AccountBusinessPage() {
  const { t } = useI18n();
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']}>
      <AccountShell title={t('business.title')} subtitle={t('business.subtitle')}>
        <BusinessApplicationView embedded />
      </AccountShell>
    </AuthGuard>
  );
}
