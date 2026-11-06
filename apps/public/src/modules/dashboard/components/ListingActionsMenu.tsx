'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DropdownMenu, useConfirm, useToast } from '@cars/ui/overlays';
import { CheckCircleIcon, EditIcon, MoreHorizontalIcon, TrashIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '../services/dashboardApi';
import { useDealerRole } from '../hooks/useDealerRole';
import type { CarStatus } from '@cars/types';

interface Props {
  id: number;
  status: CarStatus;
  onDone: () => void;
  editPath?: string;
}

export function ListingActionsMenu({ id, status, onDone, editPath }: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const role = useDealerRole();

  async function handleMarkSold() {
    const ok = await confirm({
      title: t('confirm.markSold.title'),
      message: t('confirm.markSold.message'),
      confirmLabel: t('status.sold'),
      cancelLabel: t('action.cancel'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await dashboardApi.markSold(id);
      toast.success(t('toast.listing.sold'));
      onDone();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const ok = await confirm({
      title: t('confirm.deleteListing.title'),
      message: t('confirm.deleteListing.message'),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await dashboardApi.deleteListing(id);
      toast.success(t('toast.listing.deleted'));
      onDone();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBusy(false);
    }
  }

  const items = [
    {
      key: 'edit',
      label: t('action.edit'),
      icon: <EditIcon size={16} />,
      onClick: () => router.push(editPath ?? `/dashboard/listings/${id}/edit`),
      disabled: busy,
    },
    ...(status === 'ACTIVE' || status === 'EXPIRED'
      ? [{
          key: 'sold',
          label: t('status.sold'),
          icon: <CheckCircleIcon size={16} />,
          onClick: handleMarkSold,
          disabled: busy,
        }]
      : []),
    // A salon's STAFF cannot delete (server-enforced); everyone else can.
    ...(role === 'STAFF' ? [] : [{
      key: 'delete',
      label: t('action.delete'),
      icon: <TrashIcon size={16} />,
      onClick: handleDelete,
      variant: 'danger' as const,
      disabled: busy,
    }]),
  ];

  return (
    <DropdownMenu
      trigger={<MoreHorizontalIcon size={20} />}
      items={items}
      align="right"
      showChevron={false}
      ariaLabel={t('common.actions')}
      triggerClassName="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
      menuClassName="min-w-44"
      className={busy ? 'pointer-events-none opacity-50' : undefined}
    />
  );
}
