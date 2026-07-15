'use client';

import { useState } from 'react';
import {
  useGetPlatformSettingsQuery,
  useUpdatePlatformSettingMutation,
} from '@/services/endpoints/content/platformSettingsApi';
import { Button, Input, PageLoader, Alert } from '@cars/ui/components';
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
    try {
      for (const [key, value] of Object.entries(draftSettings)) {
        await updateSetting({ key, value }).unwrap();
      }
      setDraftSettings({});
      toast.success(t('admin.content.settingsSaved'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-primary-600">
          {t('admin.content.title')}
        </p>
        <h1 className="text-xl font-bold text-gray-900">{t('admin.content.tabSettings')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('admin.content.settingsHint')}</p>
      </div>

      <PermissionGate permission="settings.manage" fallback={<Alert variant="error">{t('admin.content.settingsDenied')}</Alert>}>
        {isLoading ? (
          <PageLoader text={t('admin.loading')} />
        ) : (
          <div className="space-y-4 max-w-2xl">
            {(settings ?? []).map((s) => (
              <label key={s.key} className="block space-y-1">
                <span className="text-sm font-medium text-gray-700">{s.key}</span>
                {s.description && <span className="block text-xs text-gray-400">{s.description}</span>}
                <Input
                  value={draftSettings[s.key] ?? s.value}
                  onChange={(e) => setDraftSettings((prev) => ({ ...prev, [s.key]: e.target.value }))}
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
