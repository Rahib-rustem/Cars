'use client';

import { Modal } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';
import type { AuthResponse } from '@cars/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onVerified: (response: AuthResponse) => void | Promise<void>;
  sending?: boolean;
}

export function InquiryOtpModal({ open, onClose, onVerified, sending }: Props) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={sending ? () => {} : onClose}
      title={t('inquiry.auth.title')}
    >
      <p className="mb-5 text-sm text-gray-600">{t('inquiry.auth.hint')}</p>
      <OtpAuthFlow onSuccess={onVerified} disabled={sending} />
    </Modal>
  );
}
