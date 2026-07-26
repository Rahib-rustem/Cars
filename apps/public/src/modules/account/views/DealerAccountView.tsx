'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Button,
  Input,
  Textarea,
  Alert,
  AccountFormSkeleton,
  PhoneInput,
  CitySelect,
} from '@/design-system';
import { BadgeCheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { AsyncStatus } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { accountApi } from '@/modules/account/services/accountApi';
import { isValidOptionalEmail } from '@/modules/dashboard/components/create-listing/listingFormSchema';
import type { Dealer } from '@cars/types';

interface Props {
  showDashboardBreadcrumb?: boolean;
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{children}</p>;
}

export function DealerAccountView({ showDashboardBreadcrumb = false }: Props) {
  const { t } = useI18n();
  const { user, patchUser } = useAuth();
  const loadCities = useLoadCities();

  const [profile, setProfile] = useState<Dealer | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  const [profileStatus, setProfileStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [profileError, setProfileError] = useState('');
  const [form, setForm] = useState({
    description: '',
    website: '',
    address: '',
    city: '',
    phone: '',
    whatsapp: '',
    workingHours: '',
  });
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

  useEffect(() => {
    dashboardApi
      .getMyProfile()
      .then((d) => {
        setProfile(d);
        setForm({
          description: d.description ?? '',
          website: d.website ?? '',
          address: d.address ?? '',
          city: d.city ?? '',
          phone: d.phone ?? '',
          whatsapp: d.whatsapp ?? '',
          workingHours: d.workingHours ?? '',
        });
      })
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [t]);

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

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileStatus(AsyncStatus.LOADING);
    setProfileError('');
    try {
      const updated = await dashboardApi.updateProfile(form);
      setProfile(updated);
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

  if (loading) return <AccountFormSkeleton />;
  if (loadError) return <Alert variant="error">{loadError}</Alert>;

  const companyName = profile?.companyName?.trim() || t('dealer.title');
  const initials = companyName.slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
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

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{t('dash.account')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('account.dealer.subtitle')}</p>
        </div>
      </div>

      {/* Identity — compact summary, not a form */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-bold text-primary-700"
            aria-hidden
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate text-base font-semibold text-gray-900">{companyName}</h2>
              {profile?.verified && (
                <span
                  className="inline-flex shrink-0 text-emerald-600"
                  title={t('dealer.verified')}
                  aria-label={t('dealer.verified')}
                >
                  <BadgeCheckIcon size={18} />
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-sm text-gray-500">
              {email || t('account.email.optional')}
            </p>
            <p className="mt-2 text-xs text-gray-400">{t('account.identity.hint')}</p>
          </div>
          <div className="grid w-full gap-3 border-t border-gray-100 pt-3 sm:w-auto sm:min-w-[14rem] sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <div>
              <FieldLabel>{t('auth.name.first')}</FieldLabel>
              <p className="mt-0.5 text-sm font-medium text-gray-900">
                {[user?.firstName, user?.lastName].filter(Boolean).join(' ') || '—'}
              </p>
            </div>
            <div>
              <FieldLabel>{t('account.section.identity')}</FieldLabel>
              <p className="mt-0.5 text-sm font-medium text-gray-900">{t('nav.accountSalon')}</p>
            </div>
          </div>
        </div>

        <form noValidate onSubmit={handleSaveEmail} className="mt-4 space-y-3 border-t border-gray-100 pt-4">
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
          {emailStatus === AsyncStatus.SUCCESS && (
            <Alert variant="success">{t('account.email.saved')}</Alert>
          )}
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              isLoading={emailStatus === AsyncStatus.LOADING}
              disabled={!email.trim()}
            >
              {t('action.save')}
            </Button>
          </div>
        </form>
      </section>

      {/* Contact — constrained width so inputs stay readable */}
      <section className="max-w-2xl rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900">{t('account.section.contact')}</h2>
          <p className="mt-0.5 text-xs text-gray-500">{t('account.dealerProfile')}</p>
        </div>
        <form noValidate onSubmit={handleSaveProfile} className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <PhoneInput
              label={t('dealer.contact')}
              value={form.phone}
              onChange={(phone) => setForm((f) => ({ ...f, phone }))}
              placeholder={t('auth.phone.placeholder')}
            />
            <PhoneInput
              label={t('dealer.whatsapp')}
              value={form.whatsapp}
              onChange={(whatsapp) => setForm((f) => ({ ...f, whatsapp }))}
              placeholder={t('auth.phone.placeholder')}
            />
            <Input
              label={t('dealer.location')}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder={t('dealer.location')}
            />
            <CitySelect
              label={t('car.location')}
              value={form.city}
              onChange={(city) => setForm((f) => ({ ...f, city }))}
              loadCities={loadCities}
              placeholder={t('admin.dealers.selectCity')}
              searchPlaceholder={t('action.search')}
              emptyMessage={t('listing.filters.suggestEmpty')}
              loadFailedMessage={t('admin.cars.citiesLoadError')}
            />
            <Input
              label={t('dealer.website')}
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              placeholder={t('common.placeholder.url')}
            />
            <Input
              label={t('account.workingHours')}
              value={form.workingHours}
              onChange={(e) => setForm((f) => ({ ...f, workingHours: e.target.value }))}
              placeholder={t('account.workingHours.placeholder')}
            />
          </div>
          <Textarea
            label={t('car.description')}
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="min-h-[5.5rem] resize-y"
          />
          {profileError && <Alert variant="error">{profileError}</Alert>}
          {profileStatus === AsyncStatus.SUCCESS && (
            <Alert variant="success">{t('account.profileSaved')}</Alert>
          )}
          <div className="flex justify-end pt-1">
            <Button type="submit" size="sm" isLoading={profileStatus === AsyncStatus.LOADING}>
              {t('action.save')}
            </Button>
          </div>
        </form>
      </section>

      {/* Password — narrow column */}
      <section className="max-w-md rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900">{t('account.section.security')}</h2>
          <p className="mt-0.5 text-xs text-gray-500">{t('account.changePassword')}</p>
        </div>
        <form noValidate onSubmit={handleChangePassword} className="space-y-3.5">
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
          {pwError && <Alert variant="error">{pwError}</Alert>}
          {pwStatus === AsyncStatus.SUCCESS && (
            <Alert variant="success">{t('account.passwordSaved')}</Alert>
          )}
          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              size="sm"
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
