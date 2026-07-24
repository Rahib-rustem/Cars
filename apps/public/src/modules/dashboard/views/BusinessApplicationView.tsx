'use client';

import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, CardBody, Input, Tabs } from '@/design-system';
import { FileUpload } from '@cars/ui/file-upload';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus, type DealerBusinessType, type ImporterApplication } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { getApiErrorMessage } from '@cars/shared/errors';
import { importMediaFromUrl, uploadFileViaPresign } from '@/shared/hooks/useMediaUpload';
import { validateImageFile } from '@cars/shared/media';
import { MakeMultiChipPicker } from '../components/MakeMultiChipPicker';

interface BusinessApplicationViewProps {
  embedded?: boolean;
  /** Locks the application to one business type (e.g. importer-only page in the dealer dashboard). */
  fixedType?: DealerBusinessType;
}

export function BusinessApplicationView({ embedded = false, fixedType }: BusinessApplicationViewProps) {
  const { t } = useI18n();
  const [application, setApplication] = useState<ImporterApplication | null>(null);
  const [businessType, setBusinessType] = useState<DealerBusinessType>(fixedType ?? 'SHOWROOM');
  const [companyName, setCompanyName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [makes, setMakes] = useState<string[]>([]);
  const [documents, setDocuments] = useState<string[]>([]);
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.getImporterApplication()
      .then((current) => {
        setApplication(current);
        if (current) {
          setBusinessType(fixedType ?? current.businessType);
          setCompanyName(current.companyName);
          setTaxId(current.taxId ?? '');
          setMakes(current.makes);
          setDocuments(current.documents);
        }
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, t('common.error'), t)));
  }, [t, fixedType]);

  const isImporter = businessType === 'IMPORTER';

  async function submit() {
    if (!companyName.trim() || !taxId.trim() || documents.length === 0 || (isImporter && makes.length === 0)) {
      setError(t('importer.validation.required'));
      return;
    }
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      const saved = await dashboardApi.submitBusinessApplication({
        companyName: companyName.trim(),
        taxId: taxId.trim(),
        businessType,
        makes: isImporter ? makes : [],
        documents,
      });
      setApplication(saved);
      setStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  const pending = application?.status === 'PENDING';
  const approved = application?.status === 'APPROVED';
  const locked = pending || approved;

  async function uploadDocument(file: File): Promise<string> {
    const validation = validateImageFile(file);
    if (!validation.ok) throw new Error(t('dash.verify.error.image'));
    return uploadFileViaPresign(file, 'IMAGE');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {!embedded ? (
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('business.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('business.subtitle')}</p>
        </div>
      ) : null}
      {application && (
        <Badge variant={approved ? 'green' : pending ? 'orange' : 'red'}>
          {t(`importer.status.${application.status.toLowerCase()}` as Parameters<typeof t>[0])}
        </Badge>
      )}
      {approved ? <Alert variant="success">{t('business.approvedNote')}</Alert> : null}
      {application?.reviewNote ? <Alert variant="error">{application.reviewNote}</Alert> : null}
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
          <Input
            label={t('importer.companyName')}
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
            disabled={locked}
          />
          <Input
            label={t('importer.taxId')}
            value={taxId}
            onChange={(event) => setTaxId(event.target.value)}
            disabled={locked}
          />
          {isImporter && (
            <MakeMultiChipPicker value={makes} onChange={setMakes} disabled={locked} />
          )}
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">{t('importer.documents')}</p>
            <p className="text-xs text-gray-500">{t('importer.documentsHint')}</p>
            <FileUpload
              multiple
              maxFiles={8}
              value={documents}
              onChange={(value) => setDocuments(Array.isArray(value) ? value : value ? [value] : [])}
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
