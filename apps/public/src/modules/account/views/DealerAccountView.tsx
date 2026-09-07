'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { z } from 'zod';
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
 * Login credentials: name, email + password. The mobile phone (login identity, OTP) is
 * read-only here — shown in the banner, changed nowhere in-app. Company/contact/salon
 * fields live on the Salon profile page (/dashboard/verification) — that's the
 * customer-facing data with its own review/publish lifecycle, not account identity.
 */
export function DealerAccountView({ showDashboardBreadcrumb = false }: Props) {
  const { t } = useI18n();
  const { user, patchUser } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [profileStatus, setProfileStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [profileError, setProfileError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [pwStatus, setPwStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [pwError, setPwError] = useState('');
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });

  useEffect(() => {
    setFirstName(user?.firstName ?? '');
    setLastName(user?.lastName ?? '');
    const storedEmail = user?.email?.endsWith('@otp.placeholder') ? '' : (user?.email ?? '');
    setEmail(storedEmail);
  }, [user?.firstName, user?.lastName, user?.email]);

  const profileSchema = useMemo(
    () =>
      z.object({
        firstName: z.string().trim().min(1, t('common.fieldRequired')).max(80, t('account.profile.nameTooLong')),
        lastName: z.string().trim().max(80, t('account.profile.nameTooLong')),
        email: z
          .string()
          .trim()
          .max(255, t('account.profile.emailTooLong'))
          .refine((value) => !value || isValidOptionalEmail(value), t('account.email.invalid')),
      }),
    [t],
  );

  const profileUpdate = useMemo(() => {
    const nextFirstName = firstName.trim();
    const nextLastName = lastName.trim();
    const nextEmail = email.trim();
    return {
      ...(nextFirstName !== (user?.firstName ?? '') ? { firstName: nextFirstName } : {}),
      ...(nextLastName !== (user?.lastName ?? '') ? { lastName: nextLastName } : {}),
      ...(nextEmail && nextEmail !== (user?.email ?? '') ? { email: nextEmail } : {}),
    };
  }, [firstName, lastName, email, user?.firstName, user?.lastName, user?.email]);
  const hasChanges = Object.keys(profileUpdate).length > 0;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError('');
    const parsed = profileSchema.safeParse({ firstName, lastName, email });
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(
        parsed.error.issues.map((issue) => [issue.path[0], issue.message]),
      ) as Record<string, string>);
      return;
    }
    setFieldErrors({});
    if (!hasChanges) return;
    setProfileStatus(AsyncStatus.LOADING);
    try {
      const updated = await accountApi.updateProfile(profileUpdate);
      setFirstName(updated.firstName);
      setLastName(updated.lastName);
      setEmail(updated.email ?? '');
      patchUser({
        firstName: updated.firstName,
        lastName: updated.lastName,
        ...(updated.email ? { email: updated.email } : {}),
      });
      setProfileStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setProfileError(getApiErrorMessage(err, t('common.error'), t));
      setProfileStatus(AsyncStatus.ERROR);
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

      {/* Identity — profile header banner + name/email form */}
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

        <form noValidate onSubmit={handleSaveProfile} className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('auth.name.first')}
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                setProfileStatus(AsyncStatus.IDLE);
                setProfileError('');
                setFieldErrors((errors) => ({ ...errors, firstName: '' }));
              }}
              autoComplete="given-name"
              error={fieldErrors.firstName}
            />
            <Input
              label={t('auth.name.last')}
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                setProfileStatus(AsyncStatus.IDLE);
                setProfileError('');
                setFieldErrors((errors) => ({ ...errors, lastName: '' }));
              }}
              autoComplete="family-name"
              error={fieldErrors.lastName}
            />
          </div>
          <Input
            label={t('account.email.optional')}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setProfileStatus(AsyncStatus.IDLE);
              setProfileError('');
              setFieldErrors((errors) => ({ ...errors, email: '' }));
            }}
            placeholder={t('account.email.placeholder')}
            hint={t('account.email.hint')}
            error={fieldErrors.email}
            autoComplete="email"
          />
          {profileError && <Alert variant="error">{profileError}</Alert>}
          {profileStatus === AsyncStatus.SUCCESS && (
            <Alert variant="success">{t('account.profileSaved')}</Alert>
          )}
          <div className="flex justify-end">
            <Button
              type="submit"
              isLoading={profileStatus === AsyncStatus.LOADING}
              disabled={!hasChanges}
            >
              {t('account.profile.saveChanges')}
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
          <div className="grid gap-4 sm:grid-cols-3">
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
          <div className="flex justify-end">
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
