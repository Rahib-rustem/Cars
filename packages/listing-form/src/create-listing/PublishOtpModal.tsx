'use client';

import { Modal } from '@cars/ui/overlays';
import { useListingFormEnv, useListingFormI18n } from '../env/ListingFormEnv';
import type { AuthResponse } from '@cars/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onVerified: (response: AuthResponse) => void | Promise<void>;
  publishing?: boolean;
}

/**
 * The sign-in step a guest passes at publish. The sign-in flow itself is the app's
 * (`env.renderSignIn` — the site's OTP flow); where the app gives none (the admin panel, always
 * signed in) the modal has nothing to show and the form never opens it.
 *
 * @param props.open - Whether the modal is shown.
 * @param props.onClose - Called on close; ignored while `publishing`.
 * @param props.onVerified - Called with the new session once the guest signed in.
 * @param props.publishing - Locks the modal while the listing is being sent.
 * @returns The modal.
 *
 * @example
 * <PublishOtpModal open={otpOpen} onClose={() => setOtpOpen(false)} onVerified={publishAfterLogin} />
 */
export function PublishOtpModal({ open, onClose, onVerified, publishing }: Props) {
  const { t } = useListingFormI18n();
  const { renderSignIn } = useListingFormEnv();

  return (
    <Modal
      open={open}
      onClose={publishing ? () => {} : onClose}
      title={t('listing.publish.auth.title')}
    >
      <p className="mb-5 text-sm text-gray-600">{t('listing.publish.auth.hint')}</p>
      {renderSignIn?.({ onSuccess: onVerified, disabled: publishing })}
    </Modal>
  );
}
