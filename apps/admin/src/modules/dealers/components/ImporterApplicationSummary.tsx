import type { ReactNode } from 'react';
import type { ImporterApplication } from '@cars/types';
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
 * Read-only view of a dealer's business/importer application — used both in the pending-review
 * queue (BusinessApplicationsView) and, read-only, from the dealer edit modal for an already
 * -approved dealer (the first-step application, kept next to the later dealer profile).
 */
export function ImporterApplicationSummary({ detail }: { detail: ImporterApplication }) {
  const email = displayEmail(detail.applicantEmail);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.company')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('importer.companyName')} value={detail.companyName} />
          <Field
            label={t('importer.taxId')}
            value={<span className="font-mono tracking-wide">{detail.taxId ?? '—'}</span>}
          />
          <Field
            label={t('admin.business.activity')}
            value={(
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Badge variant={
                  (detail.operatesSalon ?? detail.businessType !== 'IMPORTER') ? 'gray' : 'blue'
                }>
                  {t((detail.operatesSalon ?? detail.businessType !== 'IMPORTER')
                    ? 'admin.business.activity.salon'
                    : 'admin.business.activity.noSalon')}
                </Badge>
                {detail.officialRequested ? (
                  <Badge variant="green">{t('admin.business.officialRequested')}</Badge>
                ) : null}
              </span>
            )}
          />
          <Field label={t('importer.city')} value={detail.city} />
          <Field label={t('importer.address')} value={detail.address} />
          <Field
            label={t('importer.website')}
            value={detail.website ? (
              <a href={detail.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                {detail.website}
              </a>
            ) : null}
          />
          {detail.makes.length > 0 && (
            <Field
              label={detail.officialRequested ? t('admin.business.officialMakes') : t('importer.makes')}
              value={detail.makes.join(', ')}
            />
          )}
          <Field label={t('admin.business.submittedAt')} value={formatDateTime(detail.createdAt)} />
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.contact')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('importer.contactPerson')} value={detail.contactPersonName} />
          <Field label={t('admin.business.applicant')} value={detail.applicantName} />
          <Field label={t('admin.business.accountPhone')} value={detail.applicantPhone} />
          <Field label={t('admin.business.accountEmail')} value={email} />
          <Field label={t('importer.whatsapp')} value={detail.whatsapp} />
        </div>
      </div>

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
