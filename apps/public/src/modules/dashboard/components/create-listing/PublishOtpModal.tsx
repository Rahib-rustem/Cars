'use client';

import { Modal } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';
import type { AuthResponse } from '@cars/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onVerified: (response: AuthResponse) => void | Promise<void>;
  publishing?: boolean;
}

export function PublishOtpModal({ open, onClose, onVerified, publishing }: Props) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={publishing ? () => {} : onClose}
      title={t('listing.publish.auth.title')}
    >
      <p className="mb-5 text-sm text-gray-600">{t('listing.publish.auth.hint')}</p>
      <OtpAuthFlow onSuccess={onVerified} disabled={publishing} />
    </Modal>
  );
}
