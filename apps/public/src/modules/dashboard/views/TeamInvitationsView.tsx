'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, ListingRowsSkeleton } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatShortDate } from '@cars/shared';
import type { MyTeamInvitation } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { authApi } from '@/modules/auth/services/authApi';

/** /devet — the SMS link: the signed-in person accepts or declines a salon's invitation. */
export function TeamInvitationsView() {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const { login } = useAuth();
  const [items, setItems] = useState<MyTeamInvitation[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    dashboardApi.getMyTeamInvitations()
      .then(setItems)
      .catch((err: unknown) => setError(getApiErrorMessage(err, t('common.error'), t)));
  }, [t]);

  async function accept(id: number) {
    setBusy(true);
    setError('');
    try {
      await dashboardApi.acceptTeamInvitation(id);
      setJoined(true);
      // Role is now DEALER and the session carries the salon — store it before leaving.
      await authApi.me().then(login).catch(() => undefined);
      window.location.href = '/dashboard';
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setBusy(false);
    }
  }

  async function decline(id: number) {
    setBusy(true);
    try {
      await dashboardApi.declineTeamInvitation(id);
      setItems((prev) => (prev ?? []).filter((i) => i.id !== id));
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('invite.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('invite.intro')}</p>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {joined && <Alert variant="success">{t('invite.accepted')}</Alert>}
      {items === null && !error ? (
        <ListingRowsSkeleton rows={2} />
      ) : items && items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-200 bg-white p-6 text-center text-sm text-gray-500">{t('invite.none')}</p>
      ) : (
        <ul className="space-y-3">
          {(items ?? []).map((inv) => (
            <li key={inv.id} className="rounded-xl border border-gray-100 bg-white p-4 shadow-card" data-testid={`my-invitation-${inv.id}`}>
              <p className="font-medium text-gray-900">
                {T('invite.as', { salon: inv.salonName, role: T(`dash.team.role.${inv.role}`) })}
              </p>
              <p className="text-sm text-gray-500">{T('dash.team.expires', { date: formatShortDate(inv.expiresAt) })}</p>
              <div className="mt-3 flex gap-2">
                <Button onClick={() => void accept(inv.id)} disabled={busy}>{t('invite.accept')}</Button>
                <Button variant="secondary" onClick={() => void decline(inv.id)} disabled={busy}>{t('invite.decline')}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
