'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Input, Alert } from '@/design-system';
import { LockIcon, UserIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AsyncStatus } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { accountApi } from '@/modules/account/services/accountApi';
import { isValidOptionalEmail } from '@/modules/dashboard/components/create-listing/listingFormSchema';

interface Props {
  showDashboardBreadcrumb?: boolean;
}

/**
 * Login credentials only (email + password). Company/contact/salon fields live on the
 * Salon profile page (/dashboard/verification) — that's the customer-facing data with
 * its own review/publish lifecycle, not account identity.
 */
export function DealerAccountView({ showDashboardBreadcrumb = false }: Props) {
  const { t } = useI18n();
  const { user, patchUser } = useAuth();

  const [email, setEmail] = useState('');
  const [emailStatus, setEmailStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [emailError, setEmailError] = useState('');

  const [pwStatus, setPwStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [pwError, setPwError] = useState('');
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });

  useEffect(() => {
    const stored = user?.email?.endsWith('@otp.placeholder') ? '' : (user?.email ?? '');
    setEmail(stored);
  }, [user?.email]);

  async function handleSaveEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailError('');
    if (!isValidOptionalEmail(email)) {
      setEmailError(t('account.email.invalid'));
      return;
    }
    const trimmed = email.trim();
    if (!trimmed) return;
    setEmailStatus(AsyncStatus.LOADING);
    try {
      const updated = await accountApi.updateProfile({ email: trimmed });
      if (updated.email) patchUser({ email: updated.email });
      setEmail(updated.email ?? '');
      setEmailStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setEmailError(getApiErrorMessage(err, t('common.error'), t));
      setEmailStatus(AsyncStatus.ERROR);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.next !== pw.confirm) {
      setPwError(t('auth.error.password.match'));
      return;
    }
    if (pw.next.length < 8) {
      setPwError(t('auth.error.password.min'));
      return;
    }
    setPwStatus(AsyncStatus.LOADING);
    setPwError('');
    try {
      await dashboardApi.changePassword({
        currentPassword: pw.current,
        newPassword: pw.next,
      });
      setPwStatus(AsyncStatus.SUCCESS);
      setPw({ current: '', next: '', confirm: '' });
    } catch (err: unknown) {
      setPwError(getApiErrorMessage(err, t('common.error'), t));
      setPwStatus(AsyncStatus.ERROR);
    }
  }

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const initials = fullName.slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {showDashboardBreadcrumb && (
        <nav className="text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/dashboard" className="hover:text-primary-600 hover:underline">
                {t('nav.dashboard')}
              </Link>
            </li>
            <li aria-hidden className="text-gray-300">
              /
            </li>
            <li className="font-medium text-gray-700">{t('dash.account')}</li>
          </ol>
        </nav>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{t('dash.account')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('account.dealer.subtitle')}</p>
      </div>

      {/* Identity — profile header banner + email form */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center gap-4 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-white px-5 py-5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-600 text-lg font-bold text-white">
            {initials || <UserIcon size={24} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-gray-900">
              {fullName || t('dash.account')}
            </p>
            <p className="mt-0.5 truncate text-sm text-gray-500">
              {user?.phone}
            </p>
          </div>
        </div>

        <form noValidate onSubmit={handleSaveEmail} className="space-y-4 p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">{t('account.section.identity')}</h2>
          </div>
          <div className="max-w-xs sm:max-w-sm">
            <Input
              label={t('account.email.optional')}
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailStatus(AsyncStatus.IDLE);
                setEmailError('');
              }}
              placeholder={t('account.email.placeholder')}
              hint={t('account.email.hint')}
              error={emailError || undefined}
              autoComplete="email"
            />
          </div>
          {emailStatus === AsyncStatus.SUCCESS && (
            <Alert variant="success">{t('account.email.saved')}</Alert>
          )}
          <div className="flex justify-end border-t border-gray-100 pt-4">
            <Button
              type="submit"
              isLoading={emailStatus === AsyncStatus.LOADING}
              disabled={!email.trim()}
            >
              {t('action.save')}
            </Button>
          </div>
        </form>
      </section>

      {/* Security */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <form noValidate onSubmit={handleChangePassword} className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
              <LockIcon size={18} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">{t('account.section.security')}</h2>
              <p className="mt-0.5 text-sm text-gray-500">{t('account.changePassword')}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('account.currentPassword')}
              type="password"
              value={pw.current}
              onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
              required
              autoComplete="current-password"
            />
            <Input
              label={t('auth.password')}
              type="password"
              value={pw.next}
              onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
              required
              autoComplete="new-password"
            />
            <Input
              label={t('auth.confirm.password')}
              type="password"
              value={pw.confirm}
              onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
              required
              autoComplete="new-password"
            />
          </div>
          {pwError && <Alert variant="error">{pwError}</Alert>}
          {pwStatus === AsyncStatus.SUCCESS && (
            <Alert variant="success">{t('account.passwordSaved')}</Alert>
          )}
          <div className="flex justify-end border-t border-gray-100 pt-4">
            <Button
              type="submit"
              variant="secondary"
              isLoading={pwStatus === AsyncStatus.LOADING}
            >
              {t('account.changePassword')}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
