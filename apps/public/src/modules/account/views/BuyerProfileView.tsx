'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Alert, Button, Input, AccountFormSkeleton } from '@/design-system';
import { BadgeCheckIcon, PhoneIcon, SendIcon, UserIcon } from '@cars/ui/icons';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { accountApi, type AccountSummary, type TelegramStatus } from '../services/accountApi';
import { AccountShell } from '../components/AccountShell';
import { isValidOptionalEmail } from '@/modules/dashboard/components/create-listing/listingFormSchema';
import { formatAzPhoneDisplay } from '@/shared/utils/azPhone';
import { AsyncStatus } from '@cars/types';

/** /account/profile — personal info only. Listings stay on /account. */
export function BuyerProfileView() {
  const { t } = useI18n();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const { patchUser, logout, logoutAll } = useAuth();
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [saveStatus, setSaveStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteStatus, setDeleteStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [deleteError, setDeleteError] = useState('');
  const [logoutAllStatus, setLogoutAllStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [logoutAllError, setLogoutAllError] = useState('');
  const [telegram, setTelegram] = useState<TelegramStatus | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [sendCodeStatus, setSendCodeStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [confirmCodeStatus, setConfirmCodeStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [emailVerifyError, setEmailVerifyError] = useState('');

  useEffect(() => {
    setLoading(true);
    accountApi
      .getSummary()
      .then((s) => {
        setSummary(s);
        setFirstName(s.firstName);
        setLastName(s.lastName);
        setEmail(s.email ?? '');
      })
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    function refreshSummary() {
      accountApi
        .getSummary()
        .then((s) => {
          setSummary(s);
          setDeleteError('');
        })
        .catch(() => {
          /* keep current summary on background refresh failure */
        });
    }

    // Linking happens in a separate Telegram tab — re-check on focus so returning here
    // reflects it without a manual reload.
    function refreshTelegram() {
      accountApi.getTelegramStatus().then(setTelegram).catch(() => null);
    }

    function onVisible() {
      if (document.visibilityState === 'visible') {
        refreshSummary();
        refreshTelegram();
      }
    }

    refreshTelegram();
    window.addEventListener('focus', refreshSummary);
    window.addEventListener('focus', refreshTelegram);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', refreshSummary);
      window.removeEventListener('focus', refreshTelegram);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const displayName = useMemo(() => {
    if (!summary) return '';
    return `${summary.firstName} ${summary.lastName}`.trim();
  }, [summary]);

  const profileSchema = useMemo(
    () =>
      z.object({
        firstName: z.string().trim().max(80, t('account.profile.nameTooLong')),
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
      ...(nextFirstName && nextFirstName !== (summary?.firstName ?? '') ? { firstName: nextFirstName } : {}),
      ...(nextLastName && nextLastName !== (summary?.lastName ?? '') ? { lastName: nextLastName } : {}),
      ...(nextEmail && nextEmail !== (summary?.email ?? '') ? { email: nextEmail } : {}),
    };
  }, [email, firstName, lastName, summary]);
  const hasChanges = Object.keys(profileUpdate).length > 0;
  const displayPhone = summary?.phone ? formatAzPhoneDisplay(summary.phone) : '';
  const hasBlockingProcesses = summary?.canDeleteAccount === false;

  async function handleLogoutAll() {
    setLogoutAllError('');
    const ok = await confirm({
      title: t('account.security.logoutAll.confirmTitle'),
      message: t('account.security.logoutAll.confirmMessage'),
      confirmLabel: t('account.security.logoutAll.button'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;

    setLogoutAllStatus(AsyncStatus.LOADING);
    try {
      await logoutAll();
      toast.success(t('account.security.logoutAll.success'));
      router.push('/login');
    } catch (err: unknown) {
      // still signed in everywhere — say why, so the user can retry
      setLogoutAllError(getApiErrorMessage(err, t('common.error'), t));
      setLogoutAllStatus(AsyncStatus.ERROR);
    }
  }

  async function handleDeleteAccount() {
    setDeleteError('');
    const ok = await confirm({
      title: t('account.delete.confirmTitle'),
      message: t('account.delete.confirmMessage'),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;

    setDeleteStatus(AsyncStatus.LOADING);
    try {
      await accountApi.deleteAccount();
      toast.success(t('account.delete.success'));
      logout();
      router.push('/');
    } catch (err: unknown) {
      setDeleteError(getApiErrorMessage(err, t('common.error'), t));
      setDeleteStatus(AsyncStatus.ERROR);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    const parsed = profileSchema.safeParse({ firstName, lastName, email });
    if (!parsed.success) {
      const errors = Object.fromEntries(
        parsed.error.issues.map((issue) => [issue.path[0], issue.message]),
      ) as Record<string, string>;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    if (!hasChanges) return;
    setSaveStatus(AsyncStatus.LOADING);
    try {
      const updated = await accountApi.updateProfile(profileUpdate);
      setSummary(updated);
      setFirstName(updated.firstName);
      setLastName(updated.lastName);
      setEmail(updated.email ?? '');
      setCodeSent(false);
      setVerifyCodeInput('');
      setEmailVerifyError('');
      patchUser({
        firstName: updated.firstName,
        lastName: updated.lastName,
        ...(updated.email ? { email: updated.email } : {}),
      });
      setSaveStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setFormError(getApiErrorMessage(err, t('common.error'), t));
      setSaveStatus(AsyncStatus.ERROR);
    }
  }

  async function handleSendVerificationCode() {
    setEmailVerifyError('');
    setSendCodeStatus(AsyncStatus.LOADING);
    try {
      await accountApi.sendEmailVerificationCode();
      setCodeSent(true);
      setSendCodeStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setEmailVerifyError(getApiErrorMessage(err, t('common.error'), t));
      setSendCodeStatus(AsyncStatus.ERROR);
    }
  }

  async function handleConfirmVerificationCode(e: React.FormEvent) {
    e.preventDefault();
    setEmailVerifyError('');
    setConfirmCodeStatus(AsyncStatus.LOADING);
    try {
      const updated = await accountApi.confirmEmailVerificationCode(verifyCodeInput.trim());
      setSummary(updated);
      setCodeSent(false);
      setVerifyCodeInput('');
      setConfirmCodeStatus(AsyncStatus.SUCCESS);
      toast.success(t('account.email.verifySuccess'));
    } catch (err: unknown) {
      setEmailVerifyError(getApiErrorMessage(err, t('common.error'), t));
      setConfirmCodeStatus(AsyncStatus.ERROR);
    }
  }

  if (loading) return <AccountFormSkeleton />;
  if (loadError) return <Alert variant="error">{loadError}</Alert>;

  return (
    <AccountShell title={t('account.personalInfo')} subtitle={t('account.personalInfo.subtitle')}>
      <div className="mx-auto max-w-2xl space-y-5">
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-white px-5 py-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-600 text-lg font-bold text-white">
              {displayName.slice(0, 1).toUpperCase() || <UserIcon size={24} />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-gray-900">
                {displayName || t('account.personalInfo')}
              </p>
              <p className="mt-0.5 text-sm text-gray-500">{t('account.profile.editHint')}</p>
            </div>
          </div>

          <form noValidate onSubmit={handleSaveProfile} className="space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">{t('account.profile.details')}</h2>
              <p className="mt-1 text-sm text-gray-500">{t('account.profile.detailsHint')}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('auth.name.first')}
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setSaveStatus(AsyncStatus.IDLE);
                  setFormError('');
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
                  setSaveStatus(AsyncStatus.IDLE);
                  setFormError('');
                  setFieldErrors((errors) => ({ ...errors, lastName: '' }));
                }}
                autoComplete="family-name"
                error={fieldErrors.lastName}
              />
            </div>
            <Input
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSaveStatus(AsyncStatus.IDLE);
                setFormError('');
                setFieldErrors((errors) => ({ ...errors, email: '' }));
              }}
              hint={t('account.email.hint')}
              autoComplete="email"
              error={fieldErrors.email}
            />

            {summary?.email && email.trim() === summary.email && (
              <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {summary.emailVerified ? (
                      <>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                          <BadgeCheckIcon size={16} />
                        </span>
                        <span className="text-sm font-medium text-emerald-700">{t('account.email.verified')}</span>
                      </>
                    ) : (
                      <>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                          <SendIcon size={16} />
                        </span>
                        <span className="text-sm font-medium text-gray-700">{t('account.email.notVerified')}</span>
                      </>
                    )}
                  </div>
                  {!summary.emailVerified && !codeSent && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      isLoading={sendCodeStatus === AsyncStatus.LOADING}
                      onClick={handleSendVerificationCode}
                    >
                      {t('account.email.sendCode')}
                    </Button>
                  )}
                </div>

                {!summary.emailVerified && !codeSent && (
                  <p className="mt-2 text-xs text-gray-500">{t('account.email.notVerifiedHint')}</p>
                )}

                {!summary.emailVerified && codeSent && (
                  <form onSubmit={handleConfirmVerificationCode} className="mt-3 flex flex-wrap items-end gap-2">
                    <Input
                      label={t('account.email.codeLabel')}
                      value={verifyCodeInput}
                      onChange={(e) => setVerifyCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder={t('account.email.codePlaceholder')}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      className="max-w-[160px]"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      isLoading={confirmCodeStatus === AsyncStatus.LOADING}
                      disabled={verifyCodeInput.trim().length !== 6}
                    >
                      {t('account.email.confirmCode')}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      isLoading={sendCodeStatus === AsyncStatus.LOADING}
                      onClick={handleSendVerificationCode}
                    >
                      {t('account.email.resendCode')}
                    </Button>
                  </form>
                )}

                {sendCodeStatus === AsyncStatus.SUCCESS && codeSent && (
                  <p className="mt-2 text-xs text-emerald-600">{t('account.email.sendCodeSuccess')}</p>
                )}
                {emailVerifyError && <p className="mt-2 text-xs text-red-600">{emailVerifyError}</p>}
              </div>
            )}

            <Input
              label={t('auth.phone')}
              value={displayPhone}
              leftIcon={<PhoneIcon size={16} />}
              readOnly
              tabIndex={-1}
            />
            {formError ? <Alert variant="error">{formError}</Alert> : null}
            {saveStatus === AsyncStatus.SUCCESS ? (
              <Alert variant="success">{t('account.profileSaved')}</Alert>
            ) : null}
            <div className="flex justify-end border-t border-gray-100 pt-4">
              <Button
                type="submit"
                isLoading={saveStatus === AsyncStatus.LOADING}
                disabled={!hasChanges}
              >
                {t('account.profile.saveChanges')}
              </Button>
            </div>
          </form>
        </section>

        {telegram?.enabled ? (
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
              <div className="flex min-w-0 items-center gap-4">
                <span
                  className={
                    telegram.linked
                      ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600'
                      : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gray-100 text-gray-500'
                  }
                >
                  {telegram.linked ? <BadgeCheckIcon size={22} /> : <SendIcon size={20} />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{t('account.telegram.title')}</p>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {telegram.linked ? t('account.telegram.connected') : t('account.telegram.hint')}
                  </p>
                </div>
              </div>
              {!telegram.linked && (
                <Button asChild variant="secondary" className="shrink-0">
                  <a href={telegram.linkUrl} target="_blank" rel="noopener noreferrer">
                    {t('account.telegram.connect')}
                  </a>
                </Button>
              )}
            </div>
          </section>
        ) : null}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold text-gray-900">{t('account.security.title')}</h2>
            <p className="mt-1 text-sm text-gray-600">{t('account.security.logoutAll.description')}</p>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            {logoutAllError ? <Alert variant="error">{logoutAllError}</Alert> : null}
            <div className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                isLoading={logoutAllStatus === AsyncStatus.LOADING}
                disabled={logoutAllStatus === AsyncStatus.LOADING}
                onClick={handleLogoutAll}
              >
                {t('account.security.logoutAll.button')}
              </Button>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          <div className="border-b border-red-100 px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold text-red-700">{t('account.delete.title')}</h2>
            <p className="mt-1 text-sm text-gray-600">{t('account.delete.description')}</p>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            {hasBlockingProcesses ? (
              <Alert variant="warning">
                <p>{t('account.delete.blocked')}</p>
                <p className="mt-1 text-sm">{t('account.delete.blockedHint')}</p>
              </Alert>
            ) : null}
            {deleteError ? <Alert variant="error">{deleteError}</Alert> : null}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {hasBlockingProcesses && (summary?.activeListings ?? 0) + (summary?.pendingListings ?? 0) > 0 ? (
                <Button asChild variant="secondary">
                  <Link href="/account">{t('account.delete.manageListings')}</Link>
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="button"
                variant="danger"
                isLoading={deleteStatus === AsyncStatus.LOADING}
                disabled={hasBlockingProcesses || deleteStatus === AsyncStatus.LOADING}
                onClick={handleDeleteAccount}
              >
                {t('account.delete.title')}
              </Button>
            </div>
          </div>
        </section>

      </div>
    </AccountShell>
  );
}
