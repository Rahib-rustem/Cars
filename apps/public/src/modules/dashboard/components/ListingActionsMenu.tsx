'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/design-system';
import { DropdownMenu, useConfirm, useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '../services/dashboardApi';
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
      onClick: () => router.push(editPath ?? `/dashboard/listings/${id}/edit`),
      disabled: busy,
    },
    ...(status === 'ACTIVE'
      ? [{
          key: 'sold',
          label: t('status.sold'),
          onClick: handleMarkSold,
          disabled: busy,
        }]
      : []),
    {
      key: 'delete',
      label: t('action.delete'),
      onClick: handleDelete,
      variant: 'danger' as const,
      disabled: busy,
    },
  ];

  return (
    <DropdownMenu
      trigger={
        <Button size="sm" variant="secondary" disabled={busy}>
          {t('common.actions')}
        </Button>
      }
      items={items}
    />
  );
}
