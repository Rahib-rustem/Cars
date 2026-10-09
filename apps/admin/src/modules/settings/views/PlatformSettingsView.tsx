'use client';

import { useState } from 'react';
import {
  useGetPlatformSettingsQuery,
  useUpdatePlatformSettingMutation,
} from '@/services/endpoints/content/platformSettingsApi';
import { Button, Input, SettingsFieldsSkeleton, Alert } from '@cars/ui/components';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { useToast } from '@cars/ui/overlays';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';

export function PlatformSettingsView() {
  const { data: settings, isLoading } = useGetPlatformSettingsQuery();
  const [updateSetting, { isLoading: updating }] = useUpdatePlatformSettingMutation();
  const [draftSettings, setDraftSettings] = useState<Record<string, string>>({});
  const toast = useToast();

  async function saveSettings() {
    let failed = false;
    for (const [key, value] of Object.entries(draftSettings)) {
      try {
        await updateSetting({ key, value }).unwrap();
        // Drop only this key as soon as it's actually persisted, so a later
        // failure in the loop doesn't leave an already-saved key sitting in
        // the draft to be silently resent (and potentially clobber a
        // concurrent edit) on the next save click.
        setDraftSettings((prev) => {
          const { [key]: _removed, ...rest } = prev;
          return rest;
        });
      } catch (err) {
        toast.error(getApiErrorMessage(err, t('common.error'), t));
        failed = true;
        break;
      }
    }
    if (!failed) {
      toast.success(t('admin.settings.saved'));
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{t('admin.settings.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('admin.settings.hint')}</p>
      </div>

      <PermissionGate
        permission="settings.manage"
        fallback={<Alert variant="error">{t('admin.settings.denied')}</Alert>}
      >
        {isLoading ? (
          <SettingsFieldsSkeleton />
        ) : (
          <div className="max-w-2xl space-y-4">
            {(settings ?? []).map((s) => (
              <label key={s.key} className="block space-y-1">
                <span className="text-sm font-medium text-gray-700">{s.key}</span>
                {s.description && (
                  <span className="block text-xs text-gray-400">{s.description}</span>
                )}
                <Input
                  value={draftSettings[s.key] ?? s.value}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, [s.key]: e.target.value }))
                  }
                />
              </label>
            ))}
            <Button onClick={saveSettings} disabled={updating || Object.keys(draftSettings).length === 0}>
              {t('action.save')}
            </Button>
          </div>
        )}
      </PermissionGate>
    </div>
  );
}
