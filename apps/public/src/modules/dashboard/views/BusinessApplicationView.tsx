'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Button, Card, CardBody, Input, Skeleton, Tabs, Textarea } from '@/design-system';
import { FileUpload } from '@cars/ui/file-upload';
import { CheckCircleIcon, ClockIcon, XCircleIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AsyncStatus, type DealerBusinessType, type ImporterApplication } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { authApi } from '@/modules/auth/services/authApi';
import { getApiErrorMessage } from '@cars/shared/errors';
import { validateBusinessDocumentFile } from '@cars/shared/media';
import { importMediaFromUrl, uploadFileViaPresign } from '@/shared/hooks/useMediaUpload';
import { MakeMultiChipPicker } from '../components/MakeMultiChipPicker';
import { displayEmail } from '@/shared/utils/otpEmail';

interface BusinessApplicationViewProps {
  embedded?: boolean;
  /** Locks the application to one business type (e.g. importer-only page in the dealer dashboard). */
  fixedType?: DealerBusinessType;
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

/** Mirrors the real form's shape (tabs, 3 paired rows, notes, upload) — no title when embedded. */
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
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </CardBody>
      </Card>
    </div>
  );
}

export function BusinessApplicationView({ embedded = false, fixedType }: BusinessApplicationViewProps) {
  const { t } = useI18n();
  const { user, login, patchUser } = useAuth();
  const [application, setApplication] = useState<ImporterApplication | null>(null);
  const [businessType, setBusinessType] = useState<DealerBusinessType>(fixedType ?? 'SHOWROOM');
  const [companyName, setCompanyName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [makes, setMakes] = useState<string[]>([]);
  const [documents, setDocuments] = useState<string[]>([]);
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Name/email live on the account, not the application — prefill from whatever's on
  // the session already (real values after a first submit, blank for a fresh OTP signup).
  useEffect(() => {
    setFirstName(user?.firstName ?? '');
    setLastName(user?.lastName ?? '');
    setEmail(displayEmail(user?.email) ?? '');
  }, [user?.firstName, user?.lastName, user?.email]);

  useEffect(() => {
    dashboardApi.getImporterApplication()
      .then((current) => {
        setApplication(current);
        if (current) {
          setBusinessType(fixedType ?? current.businessType);
          setCompanyName(current.companyName);
          setTaxId(current.taxId ?? '');
          setCity(current.city ?? '');
          setAddress(current.address ?? '');
          setWebsite(current.website ?? '');
          setNotes(current.notes ?? '');
          setMakes(current.makes);
          setDocuments(current.documents);
        }
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setInitialLoading(false));
  }, [t, fixedType]);

  // After admin approval, refresh JWT/session so dashboard access works without re-login.
  useEffect(() => {
    if (application?.status !== 'APPROVED') return;
    if (user?.role === 'DEALER' && user.dealerId != null) return;
    let cancelled = false;
    authApi.me()
      .then((me) => {
        if (!cancelled && me.userId) login(me);
      })
      .catch(() => {
        /* keep current session; user can still see approved state */
      });
    return () => { cancelled = true; };
  }, [application?.status, user?.role, user?.dealerId, login]);

  const isImporter = businessType === 'IMPORTER';
  const pending = application?.status === 'PENDING';
  const approved = application?.status === 'APPROVED';
  const rejected = application?.status === 'REJECTED';
  const locked = pending || approved;

  function validate(): Record<string, string> {
    const required = t('common.fieldRequired');
    const errors: Record<string, string> = {};
    if (!firstName.trim()) errors.firstName = required;
    if (!lastName.trim()) errors.lastName = required;
    if (!email.trim()) errors.email = required;
    if (!companyName.trim()) errors.companyName = required;
    if (!taxId.trim()) errors.taxId = required;
    if (!city.trim()) errors.city = required;
    if (!isImporter && !address.trim()) errors.address = required;
    if (isImporter && makes.length === 0) errors.makes = required;
    if (documents.length === 0) errors.documents = required;
    return errors;
  }

  async function submit() {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      // Focus/scroll to the first invalid field so the user isn't left guessing
      // which one, especially when it's below the fold.
      requestAnimationFrame(() => {
        const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalid?.focus();
      });
      return;
    }
    setFieldErrors({});
    setStatus(AsyncStatus.LOADING);
    setError('');
    setJustSubmitted(false);
    try {
      const saved = await dashboardApi.submitBusinessApplication({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        companyName: companyName.trim(),
        taxId: taxId.trim(),
        city: city.trim(),
        address: address.trim() || undefined,
        website: website.trim() || undefined,
        notes: notes.trim() || undefined,
        businessType,
        makes: isImporter ? makes : [],
        documents,
      });
      setApplication(saved);
      setJustSubmitted(true);
      setStatus(AsyncStatus.SUCCESS);
      patchUser({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  async function uploadDocument(file: File): Promise<string> {
    const validation = validateBusinessDocumentFile(file);
    if (!validation.ok) throw new Error(t('importer.documents.error.type'));
    const mediaType = file.type === 'application/pdf' ? 'DOCUMENT' : 'IMAGE';
    return uploadFileViaPresign(file, mediaType);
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

      {approved && !isImporter ? (
        <StatusPanel
          tone="approved"
          icon={<CheckCircleIcon size={22} />}
          title={t('business.status.approved.showroom.title')}
          description={t('business.status.approved.showroom.desc')}
          action={(
            <Button asChild size="sm">
              <Link href="/dashboard/verification">{t('business.status.approved.showroom.cta')}</Link>
            </Button>
          )}
        />
      ) : null}

      {approved && isImporter ? (
        <StatusPanel
          tone="approved"
          icon={<CheckCircleIcon size={22} />}
          title={t('business.status.approved.importer.title')}
          description={t('business.status.approved.importer.desc')}
          action={(
            <Button asChild size="sm">
              <Link href="/dashboard">{t('business.status.approved.importer.cta')}</Link>
            </Button>
          )}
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

      {error ? <Alert variant="error">{error}</Alert> : null}

      <Card>
        <CardBody className="space-y-4">
          {!fixedType && (
            <div>
              <Tabs
                tabs={[
                  { key: 'SHOWROOM', label: t('business.type.showroom') },
                  { key: 'IMPORTER', label: t('business.type.importer') },
                ]}
                active={businessType}
                onChange={(key) => {
                  if (!locked) setBusinessType(key as DealerBusinessType);
                }}
              />
              <p className="mt-2 text-xs text-gray-500">
                {isImporter ? t('business.importer.desc') : t('business.showroom.desc')}
              </p>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('importer.companyName')}
              value={companyName}
              onChange={(event) => {
                setCompanyName(event.target.value);
                setFieldErrors((prev) => ({ ...prev, companyName: '' }));
              }}
              disabled={locked}
              required
              error={fieldErrors.companyName}
            />
            <Input
              label={t('importer.taxId')}
              value={taxId}
              onChange={(event) => {
                setTaxId(event.target.value);
                setFieldErrors((prev) => ({ ...prev, taxId: '' }));
              }}
              disabled={locked}
              required
              error={fieldErrors.taxId}
            />
            <Input
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              disabled={locked}
              required
              error={fieldErrors.email}
            />
            <Input
              label={t('importer.city')}
              value={city}
              onChange={(event) => {
                setCity(event.target.value);
                setFieldErrors((prev) => ({ ...prev, city: '' }));
              }}
              disabled={locked}
              required
              error={fieldErrors.city}
            />
            <div className="space-y-1">
              <Input
                label={t('importer.address')}
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, address: '' }));
                }}
                disabled={locked}
                required={!isImporter}
                error={fieldErrors.address}
              />
              {!isImporter ? (
                <p className="text-xs text-gray-500">{t('importer.addressHint')}</p>
              ) : null}
            </div>
            <Input
              label={t('importer.website')}
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              disabled={locked}
              placeholder={t('common.placeholder.url')}
            />
          </div>
          <div className="space-y-1">
            <Textarea
              label={t('importer.notes')}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={locked}
              rows={3}
            />
            <p className="text-xs text-gray-500">{t('importer.notesHint')}</p>
          </div>
          {isImporter && (
            <div className="space-y-1">
              <MakeMultiChipPicker
                value={makes}
                onChange={(value) => {
                  setMakes(value);
                  setFieldErrors((prev) => ({ ...prev, makes: '' }));
                }}
                disabled={locked}
              />
              {fieldErrors.makes ? <p className="text-xs text-red-600">{fieldErrors.makes}</p> : null}
            </div>
          )}
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">
              {t('importer.documents')}
              <span className="ml-1 text-red-500">*</span>
            </p>
            <p className="text-xs text-gray-500">{t('importer.documentsHint')}</p>
            <FileUpload
              multiple
              maxFiles={8}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              value={documents}
              onChange={(value) => {
                setDocuments(Array.isArray(value) ? value : value ? [value] : []);
                setFieldErrors((prev) => ({ ...prev, documents: '' }));
              }}
              onUploadFile={uploadDocument}
              onImportUrl={(url) => importMediaFromUrl(url)}
              disabled={locked}
              labels={{
                dropHint: t('fileUpload.dropHint'),
                browse: t('fileUpload.browse'),
                orPasteUrl: t('fileUpload.orPasteUrl'),
                urlPlaceholder: t('fileUpload.urlPlaceholder'),
                addUrl: t('fileUpload.addUrl'),
                uploading: t('fileUpload.uploading'),
                remove: t('action.delete'),
                maxReached: t('fileUpload.maxReached'),
                invalidUrl: t('fileUpload.invalidUrl'),
              }}
              onError={setError}
            />
            {fieldErrors.documents ? <p className="text-xs text-red-600">{fieldErrors.documents}</p> : null}
          </div>
          <div className="space-y-3 border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-gray-900">{t('business.contactPerson')}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('auth.name.first')}
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, firstName: '' }));
                }}
                disabled={locked}
                required
                error={fieldErrors.firstName}
              />
              <Input
                label={t('auth.name.last')}
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, lastName: '' }));
                }}
                disabled={locked}
                required
                error={fieldErrors.lastName}
              />
            </div>
          </div>
          {!locked && (
            <Button type="button" onClick={() => void submit()} isLoading={status === AsyncStatus.LOADING}>
              {t('importer.submit')}
            </Button>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
