import { useState } from 'react';
import { Badge, Button, Input } from '@cars/ui/components';
import { Modal, useToast } from '@cars/ui/overlays';
import {
  useApproveDealerBrandAuthorizationMutation,
  useCreateDealerBrandAuthorizationMutation,
  useGetDealerBrandAuthorizationsQuery,
  useRevokeDealerBrandAuthorizationMutation,
  useGetDealerQuery,
  useUpdateDealerMutation,
} from '@/services/endpoints/dealers/dealersApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { t } from '@/shared/utils/t';
import type { DealerBrandAuthorizationType, DealerBusinessType } from '@cars/types';
import type { TranslationKey } from '@cars/shared/i18n';

const STATUS_LABELS = {
  PENDING: 'admin.dealers.brandAuthorization.pending',
  ACTIVE: 'admin.dealers.brandAuthorization.active',
  REVOKED: 'admin.dealers.brandAuthorization.revoked',
} as const;

interface Props {
  dealerId: number | null;
  onClose: () => void;
}

export function BrandAuthorizationsModal({ dealerId, onClose }: Props) {
  const [make, setMake] = useState('');
  const [documents, setDocuments] = useState('');
  const [authorizationType, setAuthorizationType] =
    useState<DealerBrandAuthorizationType>('OFFICIAL_REPRESENTATIVE');
  const toast = useToast();
  const { data = [], isLoading } = useGetDealerBrandAuthorizationsQuery(dealerId ?? 0, {
    skip: dealerId == null,
  });
  const [create, { isLoading: isCreating }] = useCreateDealerBrandAuthorizationMutation();
  const [approve, { isLoading: isApproving }] = useApproveDealerBrandAuthorizationMutation();
  const [revoke, { isLoading: isRevoking }] = useRevokeDealerBrandAuthorizationMutation();
  const { data: dealer } = useGetDealerQuery(dealerId ?? 0, { skip: dealerId == null });
  const [updateDealer, { isLoading: isUpdatingDealer }] = useUpdateDealerMutation();

  async function addAuthorization() {
    if (!dealerId || !make.trim()) return;
    try {
      await create({
        dealerId,
        make: make.trim(),
        authorizationType,
        documents: documents.trim() || undefined,
      }).unwrap();
      setMake('');
      setDocuments('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    }
  }

  async function updateBusinessType(businessType: DealerBusinessType) {
    if (!dealerId) return;
    try {
      await updateDealer({ id: dealerId, body: { businessType } }).unwrap();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    }
  }

  async function updateOfficial(officialRepresentative: boolean) {
    if (!dealerId) return;
    try {
      await updateDealer({ id: dealerId, body: { officialRepresentative } }).unwrap();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    }
  }

  async function updateStatus(id: number, action: 'approve' | 'revoke') {
    try {
      if (action === 'approve') await approve(id).unwrap();
      else await revoke(id).unwrap();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    }
  }

  return (
    <Modal open={dealerId != null} onClose={onClose} title={t('admin.dealers.brandAuthorizations')}>
      <div className="space-y-4 px-5 py-4">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">{t('admin.dealers.businessType')}</p>
          <div className="flex gap-2">
            {(['SHOWROOM', 'IMPORTER'] as const).map((businessType) => (
              <Button
                key={businessType}
                type="button"
                size="sm"
                variant={dealer?.businessType === businessType ? 'primary' : 'secondary'}
                onClick={() => void updateBusinessType(businessType)}
                isLoading={isUpdatingDealer}
              >
                {t(`admin.dealers.businessType.${businessType.toLowerCase()}` as TranslationKey)}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/50 p-3">
          <div>
            <p className="text-sm font-medium text-gray-900">{t('admin.business.officialRequested')}</p>
            <p className="text-xs text-gray-500">{t('business.official.hint')}</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant={dealer?.officialRepresentative ? 'primary' : 'secondary'}
            onClick={() => void updateOfficial(!dealer?.officialRepresentative)}
            isLoading={isUpdatingDealer}
          >
            {dealer?.officialRepresentative ? t('status.active') : t('status.inactive')}
          </Button>
        </div>
        <div className="flex gap-2">
          <Input
            label={t('admin.dealers.authorizedMake')}
            value={make}
            onChange={(event) => setMake(event.target.value)}
          />
          <Button
            type="button"
            className="mt-6 shrink-0"
            onClick={() => void addAuthorization()}
            disabled={!make.trim()}
            isLoading={isCreating}
          >
            {t('action.add')}
          </Button>
        </div>
        <Input
          label={t('admin.dealers.authorizationDocuments')}
          value={documents}
          onChange={(event) => setDocuments(event.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {(['OFFICIAL_REPRESENTATIVE', 'ORDER_LISTING'] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={authorizationType === type ? 'primary' : 'secondary'}
              onClick={() => setAuthorizationType(type)}
            >
              {t(`admin.dealers.authorizationType.${type.toLowerCase()}` as TranslationKey)}
            </Button>
          ))}
        </div>
        {isLoading ? (
          <p className="text-sm text-gray-500">{t('common.loading')}</p>
        ) : data.length === 0 ? (
          <p className="text-sm text-gray-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-2">
            {data.map((authorization) => (
              <div key={authorization.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3">
                <div>
                  <p className="font-medium text-gray-900">{authorization.make}</p>
                  <p className="text-xs text-gray-500">
                    {t(`admin.dealers.authorizationType.${authorization.authorizationType.toLowerCase()}` as TranslationKey)}
                  </p>
                  <Badge variant={authorization.status === 'ACTIVE' ? 'green' : authorization.status === 'PENDING' ? 'orange' : 'gray'}>
                    {t(STATUS_LABELS[authorization.status])}
                  </Badge>
                  {authorization.documents ? (
                    <p className="mt-1 text-xs text-gray-500">{authorization.documents}</p>
                  ) : null}
                </div>
                {authorization.status === 'ACTIVE' ? (
                  <Button type="button" size="sm" variant="danger" onClick={() => void updateStatus(authorization.id, 'revoke')} isLoading={isRevoking}>
                    {t('action.revoke')}
                  </Button>
                ) : (
                  <Button type="button" size="sm" onClick={() => void updateStatus(authorization.id, 'approve')} isLoading={isApproving}>
                    {t('action.approve')}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
