'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Button, Card, CardBody, Checkbox, Input, Select, Skeleton } from '@/design-system';
import { CheckCircleIcon, ClockIcon, XCircleIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AsyncStatus, type AuthResponse, type BusinessApplication } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { authApi } from '@/modules/auth/services/authApi';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatAzPhoneDisplay, normalizeAzPhone, parseAzPhoneInput } from '@/shared/utils/azPhone';
import { MakeMultiChipPicker } from '../components/MakeMultiChipPicker';
import { BusinessApplicationOtpModal } from '../components/BusinessApplicationOtpModal';
import axios from 'axios';

interface BusinessApplicationViewProps {
  embedded?: boolean;
}

/** Split a single "Ad Soyad" field the same way the backend does. */
function splitName(full: string): { firstName: string; lastName: string } {
  const trimmed = full.trim().replace(/\s+/g, ' ');
  const sep = trimmed.indexOf(' ');
  return sep < 0
    ? { firstName: trimmed, lastName: '' }
    : { firstName: trimmed.slice(0, sep), lastName: trimmed.slice(sep + 1) };
}

function StatusPanel({
  tone,
  icon,
  title,
  description,
  action,
}: {
  tone: 'pending' | 'approved' | 'rejected';
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const tones = {
    pending: 'border-amber-200 bg-amber-50 text-amber-900',
    approved: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    rejected: 'border-red-200 bg-red-50 text-red-900',
  } as const;
  const iconTone = {
    pending: 'text-amber-500',
    approved: 'text-emerald-600',
    rejected: 'text-red-600',
  } as const;

  return (
    <div className={`rounded-xl border px-4 py-4 ${tones[tone]}`}>
      <div className="flex gap-3">
        <span className={`mt-0.5 shrink-0 ${iconTone[tone]}`}>{icon}</span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold">{title}</p>
          <p className="text-sm opacity-90">{description}</p>
          {action ? <div className="pt-2">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

/** Mirrors the real (short) form: activity + name/mobile row + company + subtitle + submit. */
function BusinessApplicationSkeleton({ embedded }: { embedded: boolean }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6" aria-busy="true" aria-live="polite">
      {!embedded && (
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      )}
      <Card>
        <CardBody className="space-y-5">
          <Skeleton className="h-11 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-40 rounded-xl" />
        </CardBody>
      </Card>
    </div>
  );
}

export function BusinessApplicationView({ embedded = false }: BusinessApplicationViewProps) {
  const { t } = useI18n();
  const { user, isLoading: authLoading, login, patchUser } = useAuth();
  const isGuest = !authLoading && !user;

  const [application, setApplication] = useState<BusinessApplication | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [tagline, setTagline] = useState('');
  const [taxId, setTaxId] = useState('');
  const [address, setAddress] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [officialRequested, setOfficialRequested] = useState(false);
  const [makes, setMakes] = useState<string[]>([]);

  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showOtpGate, setShowOtpGate] = useState(false);

  // Prefill the applicant name from the account. A fresh OTP signup has no name yet, so
  // never overwrite what a guest already typed before the OTP step.
  useEffect(() => {
    const accountName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
    if (accountName) setApplicantName(accountName);
  }, [user?.firstName, user?.lastName]);

  useEffect(() => {
    // A guest has no /dealers/me application yet — skip the fetch (it would 403) and
    // go straight to a blank form; the phone is collected via OTP at submit.
    if (authLoading) return;
    if (!user) {
      setInitialLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const current = await dashboardApi.getBusinessApplication();
        if (cancelled) return;
        setApplication(current);
        if (current) {
          setOfficialRequested(Boolean(current.officialRequested));
          setMakes(current.makes ?? []);
          setCompanyName(current.companyName);
          setTagline(current.tagline ?? '');
          setTaxId(current.taxId ?? '');
          setAddress(current.address ?? '');
          setWhatsapp(current.whatsapp ?? '');
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const forbidden = axios.isAxiosError(err) && err.response?.status === 403;
        if (forbidden) {
          try {
            const me = await authApi.me();
            if (me.userId) login(me);
            const current = await dashboardApi.getBusinessApplication();
            if (cancelled) return;
            setApplication(current);
            return;
          } catch {
            setError(t('business.session.wrongAccount'));
            return;
          }
        }
        setError(getApiErrorMessage(err, t('common.error'), t));
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [t, login, authLoading, user]);

  // After admin approval the salon is already live — refresh the session so the dashboard
  // opens without a re-login.
  useEffect(() => {
    if (application?.status !== 'APPROVED') return;
    if (user?.role === 'DEALER' && user.dealerId != null) return;
    let cancelled = false;
    authApi.me()
      .then((me) => {
        if (!cancelled && me.userId) login(me);
      })
      .catch(() => {
        /* keep current session; user can still see the approved state */
      });
    return () => { cancelled = true; };
  }, [application?.status, user?.role, user?.dealerId, login]);

  const pending = application?.status === 'PENDING';
  const approved = application?.status === 'APPROVED';
  const rejected = application?.status === 'REJECTED';
  // Business type is exclusive and permanent — an existing dealer can't resubmit here.
  const alreadyADealer = user?.role === 'DEALER';
  const locked = pending || approved || alreadyADealer;

  const activityOptions = useMemo(() => {
    const soon = ` (${t('business.activity.comingSoon')})`;
    return [
      { value: 'showroom', label: t('business.type.showroom') },
      { value: 'store', label: t('business.activity.store') + soon, disabled: true },
      { value: 'service', label: t('business.activity.service') + soon, disabled: true },
      { value: 'rental', label: t('business.activity.rental') + soon, disabled: true },
    ];
  }, [t]);

  function validate(): Record<string, string> {
    const required = t('common.fieldRequired');
    const errors: Record<string, string> = {};
    if (!applicantName.trim()) errors.applicantName = required;
    if (!companyName.trim()) errors.companyName = required;
    if (whatsapp.trim() && !normalizeAzPhone(whatsapp)) {
      errors.whatsapp = t('listing.validation.contactPhone');
    }
    return errors;
  }

  /** Fires the actual POST — reached directly for an authed user, or after OTP for a guest. */
  async function doSubmit() {
    setStatus(AsyncStatus.LOADING);
    setError('');
    setJustSubmitted(false);
    const trimmedWhatsapp = whatsapp.trim();
    try {
      const saved = await dashboardApi.submitBusinessApplication({
        applicantName: applicantName.trim(),
        companyName: companyName.trim(),
        tagline: tagline.trim() || undefined,
        taxId: taxId.trim() || undefined,
        address: address.trim() || undefined,
        officialRequested,
        makes: officialRequested ? makes : [],
        whatsapp: trimmedWhatsapp ? normalizeAzPhone(trimmedWhatsapp) : undefined,
      });
      setShowOtpGate(false);
      setApplication(saved);
      setJustSubmitted(true);
      setStatus(AsyncStatus.SUCCESS);
      patchUser(splitName(applicantName));
    } catch (err: unknown) {
      // Keep the OTP modal open on failure so the real cause is visible, not hidden behind it.
      setShowOtpGate(false);
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  function submit() {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      requestAnimationFrame(() => {
        const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (typeof firstInvalid?.scrollIntoView === 'function') {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        firstInvalid?.focus();
      });
      return;
    }
    setFieldErrors({});
    // A guest confirms a mobile number via OTP first — that becomes their account, then the
    // application is posted on the fresh session.
    if (isGuest) {
      setError('');
      setShowOtpGate(true);
      return;
    }
    void doSubmit();
  }

  async function handleOtpVerified(response: AuthResponse) {
    login(response);
    await doSubmit();
  }

  if (initialLoading) {
    return <BusinessApplicationSkeleton embedded={embedded} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {!embedded ? (
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('business.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('business.subtitle')}</p>
        </div>
      ) : null}

      {justSubmitted && pending ? (
        <Alert variant="success">{t('business.submitSuccess')}</Alert>
      ) : null}

      {pending ? (
        <StatusPanel
          tone="pending"
          icon={<ClockIcon size={22} />}
          title={t('business.status.pending.title')}
          description={t('business.status.pending.desc')}
        />
      ) : null}

      {approved ? (
        <StatusPanel
          tone="approved"
          icon={<CheckCircleIcon size={22} />}
          title={t('business.status.approved.showroom.title')}
          description={t('business.status.approved.showroom.desc')}
          action={user?.role === 'DEALER' ? (
            <Button asChild size="sm">
              <Link href="/dashboard">{t('business.status.alreadyDealer.cta')}</Link>
            </Button>
          ) : undefined}
        />
      ) : null}

      {rejected ? (
        <StatusPanel
          tone="rejected"
          icon={<XCircleIcon size={22} />}
          title={t('business.status.rejected.title')}
          description={application?.reviewNote?.trim() || t('business.status.rejected.desc')}
        />
      ) : null}

      {alreadyADealer && !application ? (
        <StatusPanel
          tone="approved"
          icon={<CheckCircleIcon size={22} />}
          title={t('business.status.alreadyDealer.title')}
          description={t('business.status.alreadyDealer.desc')}
          action={(
            <Button asChild size="sm">
              <Link href="/dashboard">{t('business.status.alreadyDealer.cta')}</Link>
            </Button>
          )}
        />
      ) : null}

      {error ? <Alert variant="error">{error}</Alert> : null}

      {!locked && (
        <Card>
          <CardBody className="space-y-4">
            <p className="text-sm text-gray-500">{t('business.formHint')}</p>

            {isGuest ? (
              <Alert variant="info">{t('business.publish.guestHint')}</Alert>
            ) : null}

            <Select
              label={t('business.activity.label')}
              options={activityOptions}
              value="showroom"
              disabled
              onChange={() => { /* only Avtosalon is selectable for now */ }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('business.applicantName')}
                value={applicantName}
                onChange={(event) => {
                  setApplicantName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, applicantName: '' }));
                }}
                required
                error={fieldErrors.applicantName}
              />
              {isGuest ? (
                <Input
                  label={t('business.mobile')}
                  value=""
                  readOnly
                  disabled
                  placeholder={t('auth.phone.placeholder')}
                  hint={t('business.mobile.otpHint')}
                />
              ) : (
                <Input
                  label={t('business.mobile')}
                  value={user?.phone ? formatAzPhoneDisplay(user.phone) : ''}
                  readOnly
                  disabled
                  hint={t('business.mobile.hint')}
                />
              )}
            </div>

            <Input
              label={t('business.companyName')}
              value={companyName}
              onChange={(event) => {
                setCompanyName(event.target.value);
                setFieldErrors((prev) => ({ ...prev, companyName: '' }));
              }}
              required
              error={fieldErrors.companyName}
            />

            <Input
              label={t('business.tagline')}
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              maxLength={80}
              hint={t('business.tagline.hint')}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('business.taxId')}
                value={taxId}
                onChange={(event) => setTaxId(event.target.value)}
              />
              <Input
                label={t('business.address')}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </div>

            <Input
              label={t('business.whatsapp')}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder={t('auth.phone.placeholder')}
              hint={t('business.whatsappHint')}
              value={formatAzPhoneDisplay(whatsapp)}
              onChange={(event) => {
                setWhatsapp(parseAzPhoneInput(event.target.value));
                setFieldErrors((prev) => ({ ...prev, whatsapp: '' }));
              }}
              error={fieldErrors.whatsapp}
            />

            <div className="space-y-2 border-t border-gray-100 pt-4">
              <Checkbox
                checked={officialRequested}
                onChange={(event) => {
                  setOfficialRequested(event.target.checked);
                  if (!event.target.checked) setMakes([]);
                }}
                label={t('business.official.checkbox')}
              />
              <p className="text-xs text-gray-500">{t('business.official.hint')}</p>
              {officialRequested ? (
                <MakeMultiChipPicker
                  value={makes}
                  onChange={setMakes}
                  label={t('business.official.makes')}
                  hint={t('business.official.makesHint')}
                />
              ) : null}
            </div>

            <Button type="button" onClick={submit} isLoading={status === AsyncStatus.LOADING}>
              {t('business.submit')}
            </Button>
          </CardBody>
        </Card>
      )}

      <BusinessApplicationOtpModal
        open={showOtpGate}
        onClose={() => setShowOtpGate(false)}
        onVerified={handleOtpVerified}
        submitting={status === AsyncStatus.LOADING}
      />
    </div>
  );
}
