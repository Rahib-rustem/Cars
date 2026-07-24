'use client';

import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { Alert, Button, Input, AccountFormSkeleton } from '@/design-system';
import { PhoneIcon, UserIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { accountApi, type AccountSummary } from '../services/accountApi';
import { AccountShell } from '../components/AccountShell';
import { isValidOptionalEmail } from '@/modules/dashboard/components/create-listing/listingFormSchema';
import { formatAzPhoneDisplay } from '@/shared/utils/azPhone';
import { AsyncStatus } from '@cars/types';

/** /account/profile — personal info only. Listings stay on /account. */
export function BuyerProfileView() {
  const { t } = useI18n();
  const { patchUser } = useAuth();
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [saveStatus, setSaveStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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

      </div>
    </AccountShell>
  );
}
