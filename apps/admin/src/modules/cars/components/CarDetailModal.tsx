import {
  useArchiveCarMutation,
  useApproveCarMutation,
  useDeleteCarMutation,
  useGetCarQuery,
  useRejectCarMutation,
} from '@/services/endpoints/cars/carsApi';
import type { AdminCar, CarStatus } from '@cars/types';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import {
  Alert,
  Badge,
  Button,
  PageLoader,
} from '@cars/ui/components';
import { ListingFeatureBadges } from '@cars/ui/listing-badges';
import { RichTextViewer, isEmptyHtml } from '@cars/ui/rich-text-editor';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import {
  conditionTypeKey,
  fuelTypeKey,
  transmissionTypeKey,
  formatDateTime,
  formatMileage,
  formatPrice,
} from '@cars/shared';
import { t } from '@/shared/utils/t';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { displayEmail } from '@/shared/utils/otpEmail';
import { useState } from 'react';
import {
  DEFAULT_REJECT_PRESET,
  RejectReasonFields,
  resolveRejectReason,
  type RejectPresetId,
} from '@/modules/moderation/components/RejectReasonFields';

const STATUS_COLORS: Record<CarStatus, 'orange' | 'green' | 'red' | 'blue' | 'gray'> = {
  PENDING_REVIEW: 'orange',
  ACTIVE: 'green',
  REJECTED: 'red',
  SOLD: 'blue',
  ARCHIVED: 'gray',
};

const STATUS_LABELS: Record<CarStatus, string> = {
  PENDING_REVIEW: t('status.pending'),
  ACTIVE: t('status.active'),
  REJECTED: t('status.rejected'),
  SOLD: t('status.sold'),
  ARCHIVED: t('status.archived'),
};

function badgeLabel(key: ListingBadgeKey): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

function Spec({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value == null || value === '') return null;
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-xs text-gray-400">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-gray-900">{value}</dd>
    </div>
  );
}

interface Props {
  carId: number;
  onClose: () => void;
  onEdit: (car: AdminCar) => void;
}

export function CarDetailModal({ carId, onClose, onEdit }: Props) {
  const toast = useToast();
  const confirm = useConfirm();
  const { data: car, isLoading, isError, refetch } = useGetCarQuery(carId);
  const [approveCar, { isLoading: approving }] = useApproveCarMutation();
  const [rejectCar, { isLoading: rejecting }] = useRejectCarMutation();
  const [archiveCar, { isLoading: archiving }] = useArchiveCarMutation();
  const [deleteCar, { isLoading: deleting }] = useDeleteCarMutation();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectPreset, setRejectPreset] = useState<RejectPresetId>(DEFAULT_REJECT_PRESET);
  const [customRejectReason, setCustomRejectReason] = useState('');

  const busy = approving || rejecting || archiving || deleting;
  const resolvedRejectReason = resolveRejectReason(rejectPreset, customRejectReason);

  async function handleApprove() {
    try {
      await approveCar(carId).unwrap();
      toast.success(t('toast.mod.approved'));
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  function openReject() {
    setRejectPreset(DEFAULT_REJECT_PRESET);
    setCustomRejectReason('');
    setRejectOpen(true);
  }

  async function handleReject() {
    if (!resolvedRejectReason) return;
    try {
      await rejectCar({ id: carId, reason: resolvedRejectReason }).unwrap();
      toast.success(t('toast.mod.rejected'));
      setRejectOpen(false);
      setRejectPreset(DEFAULT_REJECT_PRESET);
      setCustomRejectReason('');
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleArchive() {
    try {
      await archiveCar(carId).unwrap();
      toast.success(t('toast.cars.archived', { count: '1' }));
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleDelete() {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.cars.deleteConfirm'),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCar(carId).unwrap();
      toast.success(t('toast.cars.deleted', { count: '1' }));
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  const images = (car?.media ?? []).filter((m) => m.mediaType === 'IMAGE');
  const video = (car?.media ?? []).find((m) => m.mediaType === 'VIDEO');
  const isSalon = Boolean(car?.dealerId);
  const sellerName = isSalon
    ? car?.dealerName
    : car?.ownerName || t('car.seller.private');

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={car ? `${car.make} ${car.model} ${car.year} · #${car.id}` : t('admin.cars.detail')}
        className="max-w-4xl"
        bodyClassName="!p-0"
      >
        {isLoading && (
          <div className="px-5 py-10">
            <PageLoader />
          </div>
        )}
        {isError && (
          <div className="space-y-3 px-5 py-6">
            <Alert variant="error">{t('common.error')}</Alert>
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              {t('action.retry')}
            </Button>
          </div>
        )}
        {car && (
          <div className="flex flex-col">
            <div className="max-h-[min(70dvh,40rem)] space-y-5 overflow-y-auto px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={STATUS_COLORS[car.status]}>{STATUS_LABELS[car.status]}</Badge>
                <span className="text-lg font-semibold text-gray-900">{formatPrice(car.price)}</span>
                <Badge variant={isSalon ? 'green' : 'gray'}>
                  {isSalon ? t('admin.cars.seller.salon') : t('admin.cars.seller.private')}
                </Badge>
              </div>

              {(images.length > 0 || car.primaryImageUrl) && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">{t('admin.cars.media')}</h3>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {(images.length > 0 ? images : [{ id: 0, url: car.primaryImageUrl!, mediaType: 'IMAGE' as const, isPrimary: true, displayOrder: 0 }]).map((m) => (
                      <img
                        key={m.id}
                        src={m.url}
                        alt=""
                        className="h-28 w-40 shrink-0 rounded-lg border border-gray-100 object-cover"
                      />
                    ))}
                  </div>
                  {video && (
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-sm font-medium text-primary-600 hover:underline"
                    >
                      {t('admin.cars.video')}
                    </a>
                  )}
                </div>
              )}

              <div>
                <h3 className="mb-2 text-sm font-semibold text-gray-800">{t('admin.cars.specs')}</h3>
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Spec label={t('car.make')} value={car.make} />
                  <Spec label={t('car.model')} value={car.model} />
                  <Spec label={t('car.year')} value={car.year} />
                  <Spec label={t('car.price')} value={formatPrice(car.price)} />
                  <Spec label={t('car.mileage')} value={formatMileage(car.mileage, 'az', car.mileageUnit ?? 'km')} />
                  <Spec label={t('car.color')} value={car.color} />
                  <Spec label={t('car.fuel')} value={t(fuelTypeKey(car.fuelType))} />
                  <Spec label={t('car.transmission')} value={t(transmissionTypeKey(car.transmission))} />
                  <Spec label={t('car.condition')} value={t(conditionTypeKey(car.condition))} />
                  <Spec label={t('car.body')} value={car.bodyType} />
                  <Spec
                    label={t('car.engine')}
                    value={car.engineSize != null ? `${(car.engineSize / 1000).toFixed(1)} L` : null}
                  />
                  <Spec label={t('car.hp')} value={car.horsepower != null ? `${car.horsepower}` : null} />
                  <Spec label={t('car.doors')} value={car.doors} />
                  <Spec label={t('car.seats')} value={car.seats} />
                  <Spec label={t('car.drivetrain')} value={car.drivetrain} />
                  <Spec label={t('car.vin')} value={car.vin} />
                  <Spec label={t('car.location')} value={car.location} />
                  <Spec label={t('car.views')} value={car.viewCount} />
                  <Spec label={t('admin.cars.createdAt')} value={formatDateTime(car.createdAt)} />
                  <Spec label={t('admin.cars.updatedAt')} value={formatDateTime(car.updatedAt)} />
                </dl>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-gray-800">{t('car.seller')}</h3>
                <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Spec label={t('admin.cars.seller')} value={sellerName} />
                  {isSalon ? (
                    <>
                      <Spec label={t('auth.email')} value={displayEmail(car.dealerEmail)} />
                      <Spec label={t('auth.phone')} value={car.dealerPhone} />
                      <Spec
                        label={t('dealer.verified')}
                        value={car.dealerVerified ? t('common.yes') : t('common.no')}
                      />
                    </>
                  ) : (
                    <>
                      <Spec label={t('auth.email')} value={displayEmail(car.ownerEmail)} />
                      <Spec label={t('auth.phone')} value={car.ownerPhone} />
                    </>
                  )}
                </dl>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-gray-800">{t('car.listingBadges')}</h3>
                <ListingFeatureBadges car={car} getLabel={badgeLabel} requireVerifiedDealerForShowroom={false} />
              </div>

              {car.extras && car.extras.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">{t('car.extras')}</h3>
                  <p className="text-sm text-gray-700">{car.extras.join(', ')}</p>
                </div>
              )}

              {!isEmptyHtml(car.description ?? '') && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">{t('car.description')}</h3>
                  <RichTextViewer html={car.description!} className="text-gray-700" />
                </div>
              )}

              {car.rejectionReason && (
                <Alert variant="error">
                  {t('admin.mod.reject.reason')}: {car.rejectionReason}
                </Alert>
              )}
            </div>

            <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 border-t border-gray-100 bg-white px-5 py-3">
              <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={busy}>
                {t('admin.mod.action.close')}
              </Button>
              <PermissionGate permission="cars.update">
                <Button type="button" variant="secondary" size="sm" onClick={() => onEdit(car)} disabled={busy}>
                  {t('admin.mod.action.edit')}
                </Button>
              </PermissionGate>
              {car.status === 'PENDING_REVIEW' && (
                <PermissionGate permission="moderation.update">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={openReject}
                    disabled={busy}
                  >
                    {t('admin.mod.action.reject')}
                  </Button>
                  <Button type="button" size="sm" onClick={handleApprove} isLoading={approving}>
                    {t('admin.mod.action.approve')}
                  </Button>
                </PermissionGate>
              )}
              {car.status !== 'ARCHIVED' && (
                <PermissionGate permission="cars.update">
                  <Button type="button" variant="secondary" size="sm" onClick={handleArchive} isLoading={archiving}>
                    {t('admin.mod.action.archive')}
                  </Button>
                </PermissionGate>
              )}
              <PermissionGate permission="cars.delete">
                <Button type="button" variant="danger" size="sm" onClick={handleDelete} isLoading={deleting}>
                  {t('action.delete')}
                </Button>
              </PermissionGate>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={t('admin.mod.reject.reason')}
      >
        <div className="space-y-4">
          <RejectReasonFields
            presetId={rejectPreset}
            customReason={customRejectReason}
            onPresetChange={setRejectPreset}
            onCustomChange={setCustomRejectReason}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectOpen(false)}>
              {t('action.cancel')}
            </Button>
            <Button onClick={handleReject} disabled={!resolvedRejectReason} isLoading={rejecting}>
              {t('action.reject')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
