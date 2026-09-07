import type { ReactNode } from 'react';
import type { BusinessApplication } from '@cars/types';
import { Badge } from '@cars/ui/components';
import { formatDateTime } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { displayEmail } from '@/shared/utils/otpEmail';

export function isPdfUrl(url: string): boolean {
  try {
    const path = new URL(url, 'http://localhost').pathname.toLowerCase();
    return path.endsWith('.pdf');
  } catch {
    return url.toLowerCase().split('?')[0].endsWith('.pdf');
  }
}

export function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-gray-900">{value || '—'}</div>
    </div>
  );
}

/**
 * Read-only view of a dealer's business (Avtosalon) application — used both in the pending-review
 * queue (BusinessApplicationsView) and, read-only, from the dealer edit modal for an already
 * -approved dealer (the first-step application, kept next to the later dealer profile).
 */
export function BusinessApplicationSummary({ detail }: { detail: BusinessApplication }) {
  const email = displayEmail(detail.applicantEmail);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.company')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('business.companyName')} value={detail.companyName} />
          <Field
            label={t('business.taxId')}
            value={<span className="font-mono tracking-wide">{detail.taxId ?? '—'}</span>}
          />
          <Field
            label={t('admin.business.activity')}
            value={(
              <Badge variant={detail.officialRequested ? 'green' : 'gray'}>
                {t(detail.officialRequested ? 'admin.business.role.distributor' : 'admin.business.role.diler')}
              </Badge>
            )}
          />
          <Field label={t('business.tagline')} value={detail.tagline} />
          <Field label={t('business.city')} value={detail.city} />
          <Field
            label={t('business.address')}
            value={(detail.addresses?.length ? detail.addresses : [detail.address].filter(Boolean))
              .map((a, i) => <div key={i}>{a}</div>)}
          />
          <Field label={t('account.workingHours')} value={detail.workingHours} />
          <Field
            label={t('business.website')}
            value={detail.website ? (
              <a href={detail.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                {detail.website}
              </a>
            ) : null}
          />
          {detail.makes.length > 0 && (
            <Field
              label={detail.officialRequested ? t('admin.business.officialMakes') : t('business.makes')}
              value={detail.makes.join(', ')}
            />
          )}
          <Field label={t('admin.business.submittedAt')} value={formatDateTime(detail.createdAt)} />
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.contact')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('admin.business.applicant')} value={detail.applicantName} />
          <Field label={t('admin.business.accountPhone')} value={detail.applicantPhone} />
          <Field label={t('admin.business.accountEmail')} value={email} />
          <Field label={t('business.phone')} value={detail.phone} />
          <Field label={t('business.whatsapp')} value={detail.whatsapp} />
        </div>
      </div>

      {(detail.offersFinancing || detail.offersTradeIn || detail.offersWarranty || detail.offersTestDrive
        || detail.logoUrl || (detail.coverPhotoUrls?.length ?? 0) > 0) ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('business.section.services')}</h3>
          <div className="flex flex-wrap gap-2">
            {detail.offersFinancing && <Badge variant="gray">{t('dealer.finance')}</Badge>}
            {detail.offersTradeIn && <Badge variant="gray">{t('dealer.tradeIn')}</Badge>}
            {detail.offersWarranty && <Badge variant="gray">{t('dealer.warranty')}</Badge>}
            {detail.offersTestDrive && <Badge variant="gray">{t('dealer.testDrive')}</Badge>}
          </div>
          {(detail.logoUrl || (detail.coverPhotoUrls?.length ?? 0) > 0) && (
            <div className="mt-3 flex flex-wrap gap-3">
              {detail.logoUrl && (
                <div>
                  <p className="mb-1 text-xs text-gray-500">{t('dash.salon.form.logo')}</p>
                  <img src={detail.logoUrl} alt={t('dash.salon.form.logo')}
                    className="h-16 w-16 rounded-md border border-gray-200 object-cover" />
                </div>
              )}
              {(detail.coverPhotoUrls ?? []).map((url, i) => (
                <div key={url}>
                  <p className="mb-1 text-xs text-gray-500">{t('business.cover')} {i + 1}</p>
                  <img src={url} alt={t('business.cover')}
                    className="h-16 w-28 rounded-md border border-gray-200 object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {detail.notes?.trim() ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.notes')}</h3>
          <p className="whitespace-pre-wrap rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-800">
            {detail.notes}
          </p>
        </div>
      ) : null}

      {detail.documents.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.documents')}</h3>
          <div className="flex flex-wrap gap-2">
            {detail.documents.map((url, index) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                title={t('admin.business.document', { index: String(index + 1) })}
                className="group relative h-16 w-16 overflow-hidden rounded-md border border-gray-200 bg-gray-50 transition hover:border-primary-400"
              >
                {isPdfUrl(url) ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-center">
                    <span className="text-[10px] font-semibold text-primary-700">{t('admin.business.pdf')}</span>
                    <span className="text-[9px] text-gray-500">{index + 1}</span>
                  </div>
                ) : (
                  <>
                    <img
                      src={url}
                      alt={t('admin.business.document', { index: String(index + 1) })}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 text-[9px] font-medium text-white">
                      {index + 1}
                    </span>
                  </>
                )}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
