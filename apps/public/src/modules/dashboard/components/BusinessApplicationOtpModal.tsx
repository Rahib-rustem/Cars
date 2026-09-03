'use client';

import { Modal } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';
import type { AuthResponse } from '@cars/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onVerified: (response: AuthResponse) => void | Promise<void>;
  /** True while the application POST that follows verification is in flight. */
  submitting?: boolean;
}

/**
 * Mobile-number confirmation gate for a guest business application — mirrors the guest
 * listing-publish flow. The phone + OTP become the applicant's account; the application
 * is then submitted on that fresh session.
 */
export function BusinessApplicationOtpModal({ open, onClose, onVerified, submitting }: Props) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={submitting ? () => {} : onClose}
      title={t('business.otp.title')}
    >
      <p className="mb-5 text-sm text-gray-600">{t('business.otp.hint')}</p>
      <OtpAuthFlow onSuccess={onVerified} disabled={submitting} />
    </Modal>
  );
}
