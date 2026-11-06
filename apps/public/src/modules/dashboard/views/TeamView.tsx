'use client';

import { useCallback, useEffect, useState } from 'react';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { Alert, Button, Input, ListingRowsSkeleton } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatShortDate } from '@cars/shared';
import type { DealerTeam, DealerTeamRole } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { invalidateDealerRole } from '../hooks/useDealerRole';

/** /dashboard/team — members, open invitations, invite; what is offered depends on my role. */
export function TeamView() {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const { user } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const [team, setTeam] = useState<DealerTeam | null>(null);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<DealerTeamRole>('STAFF');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    dashboardApi.getTeam()
      .then((data) => { setTeam(data); setError(''); })
      .catch((err: unknown) => setError(getApiErrorMessage(err, t('common.error'), t)));
  }, [t]);

  useEffect(load, [load]);

  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await action();
      if (success) toast.success(success);
      invalidateDealerRole();
      load();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <Alert variant="error">{error}</Alert>;
  if (!team) return <ListingRowsSkeleton rows={3} />;

  const me = team.myRole;
  const canStaff = me === 'OWNER' || me === 'MANAGER';
  const canManagers = me === 'OWNER';
  const taken = team.members.length - 1 + team.invitations.length;
  const roleLabel = (r: DealerTeamRole) => T(`dash.team.role.${r}`);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('dash.team.title')}</h1>
          <p className="mt-1 max-w-xl text-sm text-gray-500">{t('dash.team.intro')}</p>
        </div>
        <span className="text-sm tabular-nums text-gray-500" data-testid="team-count">
          {T('dash.team.count', { count: String(taken), max: String(team.maxMembers) })}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="space-y-3">
          <h2 className="font-semibold text-gray-900">{t('dash.team.members')}</h2>
          <ul className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white shadow-card">
            {team.members.map((m) => {
              const isMe = m.userId === Number(user?.id);
              const removable = !isMe && m.role !== 'OWNER' && (m.role === 'STAFF' ? canStaff : canManagers);
              return (
                <li key={m.userId} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4" data-testid={`member-${m.userId}`}>
                  <div className="min-w-0 basis-full sm:basis-auto sm:flex-1">
                    <p className="font-medium text-gray-900">
                      {m.name} {isMe && <span className="text-sm font-normal text-gray-400">({t('dash.team.you')})</span>}
                    </p>
                    <p className="text-sm text-gray-500">
                      {m.phone}{m.joinedAt ? ` · ${T('dash.team.joined', { date: formatShortDate(m.joinedAt) })}` : ''}
                    </p>
                  </div>
                  {canManagers && m.role !== 'OWNER' ? (
                    <select
                      aria-label={`${t('dash.team.role')}: ${m.name}`}
                      value={m.role}
                      disabled={busy}
                      onChange={(e) => void run(() => dashboardApi.changeTeamRole(m.userId, e.target.value as DealerTeamRole))}
                      className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm"
                    >
                      <option value="MANAGER">{roleLabel('MANAGER')}</option>
                      <option value="STAFF">{roleLabel('STAFF')}</option>
                    </select>
                  ) : (
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">{roleLabel(m.role)}</span>
                  )}
                  {removable && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={async () => {
                        const ok = await confirm({
                          title: t('dash.team.remove'),
                          message: T('dash.team.removeConfirm', { name: m.name }),
                          confirmLabel: t('dash.team.remove'),
                          cancelLabel: t('action.cancel'),
                          variant: 'danger',
                        });
                        if (ok) void run(() => dashboardApi.removeTeamMember(m.userId));
                      }}
                    >
                      {t('dash.team.remove')}
                    </Button>
                  )}
                  {isMe && m.role !== 'OWNER' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const ok = await confirm({
                          title: t('dash.team.leave'),
                          message: t('dash.team.leaveConfirm'),
                          confirmLabel: t('dash.team.leave'),
                          cancelLabel: t('action.cancel'),
                          variant: 'danger',
                        });
                        if (!ok) return;
                        await dashboardApi.removeTeamMember(m.userId).then(() => { window.location.href = '/'; })
                          .catch((err: unknown) => toast.error(getApiErrorMessage(err, t('common.error'), t)));
                      }}
                    >
                      {t('dash.team.leave')}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>

          {team.invitations.length > 0 && (
            <>
              <h2 className="pt-2 font-semibold text-gray-900">{t('dash.team.invitations')}</h2>
              <ul className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white shadow-card">
                {team.invitations.map((inv) => (
                  <li key={inv.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4" data-testid={`invitation-${inv.id}`}>
                    <div className="min-w-0 basis-full sm:basis-auto sm:flex-1">
                      <p className="font-medium text-gray-900">{inv.phone} · {roleLabel(inv.role)}</p>
                      <p className="text-sm text-gray-500">
                        {T('dash.team.expires', { date: formatShortDate(inv.expiresAt) })}
                        {!inv.smsSent && <span className="ml-2 font-medium text-red-600">{t('dash.team.smsFailed')}</span>}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => dashboardApi.resendTeamInvitation(inv.id), t('dash.team.invited'))}>
                      {t('dash.team.resend')}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => dashboardApi.cancelTeamInvitation(inv.id))}>
                      {t('dash.team.cancel')}
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {canStaff && (
          <section className="h-fit space-y-3 rounded-xl border border-gray-100 bg-white p-4 shadow-card" data-testid="invite-form">
            <h2 className="font-semibold text-gray-900">{t('dash.team.invite')}</h2>
            <Input label={t('dash.team.phone')} inputMode="tel" placeholder="+994 50 123 45 67" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-gray-700">{t('dash.team.role')}</legend>
              {(canManagers ? (['MANAGER', 'STAFF'] as const) : (['STAFF'] as const)).map((r) => (
                <label key={r} className="flex items-start gap-2 text-sm">
                  <input type="radio" name="team-role" value={r} checked={role === r} onChange={() => setRole(r)} className="mt-1" />
                  <span>
                    <span className="font-medium text-gray-900">{roleLabel(r)}</span>
                    <span className="block text-gray-500">{T(`dash.team.roleHint.${r}`)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <Button
              className="w-full"
              disabled={busy || !phone.trim() || taken >= team.maxMembers}
              onClick={() => void run(async () => {
                await dashboardApi.inviteToTeam({ phone: phone.trim(), role: canManagers ? role : 'STAFF' });
                setPhone('');
              }, t('dash.team.invited'))}
            >
              {t('dash.team.send')}
            </Button>
          </section>
        )}
      </div>
    </div>
  );
}
