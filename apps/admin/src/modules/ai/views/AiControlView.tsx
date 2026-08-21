import { useMemo, useState } from 'react';
import {
  useGetAiDashboardQuery,
  useGetAiSettingsQuery,
  useUpdateAiSettingMutation,
  useUpdateAiBillingMutation,
  useGetAiUsageQuery,
  useGetAiEventsQuery,
  type AiBillingAccount,
  type AiBillingStatus,
  type AiModerationEventDto,
  type AiUsageLogDto,
} from '@/services/endpoints/ai/aiApi';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  AiControlSkeleton,
  Input,
  Select,
} from '@cars/ui/components';
import { DataTable, Switch, type DataTableColumn } from '@cars/ui/data-table';
import { formatDateTime } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useToast } from '@cars/ui/overlays';

/** These settings have no corresponding feature anywhere in the backend (verified by a full
 * codebase search) — the toggle/value can be edited but has zero effect. Flagged in the UI so
 * that isn't mistaken for a working switch. */
const INACTIVE_SETTING_KEYS = new Set([
  'ai_search_enabled',
  'ai_description_enabled',
  'ai_price_badge_enabled',
  'vin_autofill_enabled',
  'ai_search_daily_limit_buyer',
  'ai_search_daily_limit_dealer',
]);

/** Raw model-id strings with no validation on this free-text field — a typo silently breaks
 * moderation. In practice the model has only ever been changed via a migration (V55, V71), so
 * it's edited there, not from this live settings grid. */
const HIDDEN_SETTING_KEYS = new Set(['gemini_model']);

function statusLabel(status: string): string {
  switch (status) {
    case 'ONLINE':
      return t('status.online');
    case 'OFFLINE':
      return t('status.offline');
    case 'ACTIVE':
      return t('status.active');
    case 'PAST_DUE':
      return t('status.pastDue');
    case 'DISABLED':
      return t('status.disabled');
    case 'UNKNOWN':
      return t('status.unknown');
    default:
      return status;
  }
}

function statusBadge(status: string) {
  const label = statusLabel(status);
  if (status === 'ONLINE' || status === 'ACTIVE') return <Badge variant="green">{label}</Badge>;
  if (status === 'PAST_DUE' || status === 'OFFLINE') return <Badge variant="red">{label}</Badge>;
  return <Badge variant="gray">{label}</Badge>;
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

export function AiControlView() {
  const toast = useToast();
  const { data: dashboard, isLoading } = useGetAiDashboardQuery();
  const { data: settings } = useGetAiSettingsQuery();
  const [updateSetting, { isLoading: savingSetting }] = useUpdateAiSettingMutation();
  const [updateBilling, { isLoading: savingBilling }] = useUpdateAiBillingMutation();
  const [draftSettings, setDraftSettings] = useState<Record<string, string>>({});
  const [billingDraft, setBillingDraft] = useState<Record<string, Partial<AiBillingAccount>>>({});
  const [editingBilling, setEditingBilling] = useState<string | null>(null);
  const [expandedEvent, setExpandedEvent] = useState<number | null>(null);

  const usageTable = useServerTable(15);
  const eventsTable = useServerTable(15);
  const { data: usagePage, isLoading: usageLoading } = useGetAiUsageQuery(usageTable.queryParams);
  const { data: eventsPage, isLoading: eventsLoading } = useGetAiEventsQuery(
    eventsTable.queryParams
  );

  const usageColumns = useMemo<DataTableColumn<AiUsageLogDto>[]>(
    () => [
      {
        key: 'createdAt',
        label: t('admin.ai.col.time'),
        render: (r) => formatDateTime(r.createdAt),
      },
      { key: 'service', label: t('admin.ai.col.service') },
      { key: 'feature', label: t('admin.ai.col.feature') },
      {
        key: 'tokensUsed',
        label: t('admin.ai.col.tokens'),
        render: (r) => String(r.tokensUsed ?? 0),
      },
      {
        key: 'costUsd',
        label: t('admin.ai.col.cost'),
        render: (r) => `$${(r.costUsd ?? 0).toFixed(6)}`,
      },
      {
        key: 'success',
        label: t('admin.ai.col.success'),
        render: (r) =>
          r.success ? (
            <Badge variant="green">{t('common.yes')}</Badge>
          ) : (
            <Badge variant="red">{t('common.no')}</Badge>
          ),
      },
    ],
    []
  );

  const eventColumns = useMemo<DataTableColumn<AiModerationEventDto>[]>(
    () => [
      {
        key: 'createdAt',
        label: t('admin.ai.col.time'),
        render: (r) => formatDateTime(r.createdAt),
      },
      {
        key: 'carId',
        label: t('admin.ai.col.car'),
        render: (r) => (r.carId != null ? String(r.carId) : '—'),
      },
      { key: 'stage', label: t('admin.ai.col.stage') },
      { key: 'decision', label: t('admin.ai.col.decision') },
      { key: 'provider', label: t('admin.ai.col.provider'), render: (r) => r.provider ?? '—' },
      {
        key: 'costUsd',
        label: t('admin.ai.col.cost'),
        render: (r) => (r.costUsd != null ? `$${Number(r.costUsd).toFixed(6)}` : '—'),
      },
      {
        key: 'message',
        label: t('admin.ai.col.message'),
        render: (r) => (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => setExpandedEvent((prev) => (prev === r.id ? null : r.id))}
          >
            {r.message ? r.message.slice(0, 48) : t('admin.ai.viewDetails')}
          </Button>
        ),
      },
    ],
    []
  );

  async function saveSettings() {
    try {
      for (const [key, value] of Object.entries(draftSettings)) {
        await updateSetting({ key, value }).unwrap();
      }
      setDraftSettings({});
      toast.success(t('admin.ai.settingsSaved'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function saveBilling(provider: string, account: AiBillingAccount) {
    const draft = billingDraft[provider] ?? {};
    try {
      await updateBilling({
        provider,
        body: {
          status: (draft.status as AiBillingStatus) ?? account.status,
          lastPaymentAt:
            draft.lastPaymentAt !== undefined ? draft.lastPaymentAt : account.lastPaymentAt,
          nextPaymentAt:
            draft.nextPaymentAt !== undefined ? draft.nextPaymentAt : account.nextPaymentAt,
          billingPortalUrl:
            draft.billingPortalUrl !== undefined
              ? draft.billingPortalUrl
              : account.billingPortalUrl,
          notes: draft.notes !== undefined ? draft.notes : account.notes,
        },
      }).unwrap();
      setBillingDraft((prev) => {
        const next = { ...prev };
        delete next[provider];
        return next;
      });
      setEditingBilling(null);
      toast.success(t('admin.ai.billingSaved'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  if (isLoading || !dashboard) {
    return <AiControlSkeleton />;
  }

  const expanded = eventsPage?.content.find((e) => e.id === expandedEvent);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-primary-600 text-xs font-medium uppercase tracking-wide">
          {t('admin.ai.eyebrow')}
        </p>
        <h1 className="text-xl font-bold text-gray-900">{t('admin.ai.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('admin.ai.subtitle')}</p>
      </div>

      {(dashboard.budgetWarning || dashboard.hardCapReached) && (
        <Alert variant={dashboard.hardCapReached ? 'error' : 'warning'}>
          {dashboard.hardCapReached
            ? t('admin.ai.hardCapReached', { amount: String(dashboard.hardCapUsd) })
            : t('admin.ai.budgetWarning', { amount: String(dashboard.monthlyBudgetUsd) })}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardBody className="space-y-1">
            <p className="text-xs text-gray-500">{t('admin.ai.mtdSpend')}</p>
            <p className="text-2xl font-bold text-gray-900">
              ${Number(dashboard.monthToDateSpendUsd ?? 0).toFixed(4)}
            </p>
            <p className="text-xs text-gray-400">
              {dashboard.services
                .filter((s) => s.id === 'gemini_flash' || s.id === 'openai_vision')
                .map((s) => `${s.name}: $${Number(s.costMtdUsd ?? 0).toFixed(4)}`)
                .join(' · ')}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="space-y-1">
            <p className="text-xs text-gray-500">{t('admin.ai.monthlyBudget')}</p>
            <p className="text-2xl font-bold text-gray-900">${dashboard.monthlyBudgetUsd}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="space-y-1">
            <p className="text-xs text-gray-500">{t('admin.ai.hardCap')}</p>
            <p className="text-2xl font-bold text-gray-900">${dashboard.hardCapUsd}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="space-y-1">
            <p className="text-xs text-gray-500">{t('admin.ai.moderation')}</p>
            {dashboard.moderationEnabled ? (
              <Badge variant="green">{t('status.active')}</Badge>
            ) : (
              <Badge variant="red">{t('status.inactive')}</Badge>
            )}
          </CardBody>
        </Card>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('admin.ai.services')}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {dashboard.services.map((s) => (
            <Card key={s.id}>
              <CardBody className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-gray-900">{s.name}</p>
                  {statusBadge(s.status)}
                </div>
                <p className="text-sm text-gray-500">
                  {t('admin.ai.callsMtd')}: {s.callsMtd}
                </p>
                <p className="text-sm text-gray-500">
                  {t('admin.ai.costMtd')}: ${Number(s.costMtdUsd ?? 0).toFixed(4)}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('admin.ai.billing')}</h2>
        <p className="text-sm text-gray-500">{t('admin.ai.billingHint')}</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {dashboard.billingAccounts.map((account) => {
            const draft = billingDraft[account.provider] ?? {};
            return (
              <Card key={account.provider}>
                <CardBody className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-gray-900">{account.displayName}</p>
                      <p className="text-xs text-gray-400">{account.provider}</p>
                    </div>
                    {statusBadge(String(draft.status ?? account.status))}
                  </div>

                  {editingBilling !== account.provider ? (
                    <>
                      <div className="space-y-0.5 text-sm text-gray-600">
                        <p>
                          {t('admin.ai.lastPayment')}:{' '}
                          {account.lastPaymentAt ? formatDateTime(account.lastPaymentAt) : '—'}
                        </p>
                        <p>
                          {t('admin.ai.nextPayment')}:{' '}
                          {account.nextPaymentAt ? formatDateTime(account.nextPaymentAt) : '—'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {account.billingPortalUrl && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              window.open(
                                account.billingPortalUrl!,
                                '_blank',
                                'noopener,noreferrer'
                              )
                            }
                          >
                            {t('admin.ai.openPortal')}
                          </Button>
                        )}
                        <PermissionGate permission="ai.manage">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditingBilling(account.provider)}
                          >
                            {t('action.edit')}
                          </Button>
                        </PermissionGate>
                      </div>
                    </>
                  ) : (
                    <PermissionGate permission="ai.manage">
                      <Select
                        label={t('admin.ai.billingStatus')}
                        value={String(draft.status ?? account.status)}
                        onChange={(e) =>
                          setBillingDraft((prev) => ({
                            ...prev,
                            [account.provider]: {
                              ...prev[account.provider],
                              status: e.target.value as AiBillingStatus,
                            },
                          }))
                        }
                        options={[
                          { value: 'ACTIVE', label: t('status.active') },
                          { value: 'PAST_DUE', label: t('status.pastDue') },
                          { value: 'DISABLED', label: t('status.disabled') },
                          { value: 'UNKNOWN', label: t('status.unknown') },
                        ]}
                      />
                      <p className="text-xs text-gray-500">{t('admin.ai.billingStatusHint')}</p>
                      <Input
                        type="datetime-local"
                        label={t('admin.ai.lastPayment')}
                        hint={
                          !(
                            (draft.lastPaymentAt as string | null | undefined) ??
                            account.lastPaymentAt
                          )
                            ? t('admin.ai.paymentDateEmpty')
                            : undefined
                        }
                        value={toLocalInput(
                          (draft.lastPaymentAt as string | null | undefined) ??
                            account.lastPaymentAt
                        )}
                        onChange={(e) =>
                          setBillingDraft((prev) => ({
                            ...prev,
                            [account.provider]: {
                              ...prev[account.provider],
                              lastPaymentAt: fromLocalInput(e.target.value),
                            },
                          }))
                        }
                      />
                      <Input
                        type="datetime-local"
                        label={t('admin.ai.nextPayment')}
                        hint={
                          !(
                            (draft.nextPaymentAt as string | null | undefined) ??
                            account.nextPaymentAt
                          )
                            ? t('admin.ai.paymentDateEmpty')
                            : undefined
                        }
                        value={toLocalInput(
                          (draft.nextPaymentAt as string | null | undefined) ??
                            account.nextPaymentAt
                        )}
                        onChange={(e) =>
                          setBillingDraft((prev) => ({
                            ...prev,
                            [account.provider]: {
                              ...prev[account.provider],
                              nextPaymentAt: fromLocalInput(e.target.value),
                            },
                          }))
                        }
                      />
                      <Input
                        label={t('admin.ai.portalUrl')}
                        value={
                          (draft.billingPortalUrl as string | null | undefined) ??
                          account.billingPortalUrl ??
                          ''
                        }
                        onChange={(e) =>
                          setBillingDraft((prev) => ({
                            ...prev,
                            [account.provider]: {
                              ...prev[account.provider],
                              billingPortalUrl: e.target.value,
                            },
                          }))
                        }
                      />
                      <Input
                        label={t('admin.ai.notes')}
                        value={(draft.notes as string | null | undefined) ?? account.notes ?? ''}
                        onChange={(e) =>
                          setBillingDraft((prev) => ({
                            ...prev,
                            [account.provider]: {
                              ...prev[account.provider],
                              notes: e.target.value,
                            },
                          }))
                        }
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void saveBilling(account.provider, account)}
                          disabled={savingBilling || !billingDraft[account.provider]}
                        >
                          {t('action.save')}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setBillingDraft((prev) => {
                              const next = { ...prev };
                              delete next[account.provider];
                              return next;
                            });
                            setEditingBilling(null);
                          }}
                        >
                          {t('action.cancel')}
                        </Button>
                      </div>
                    </PermissionGate>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('admin.ai.toggles')}</h2>
        <PermissionGate
          permission="ai.manage"
          fallback={<Alert variant="error">{t('admin.ai.settingsDenied')}</Alert>}
        >
          <div className="space-y-4">
            <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
              {(settings ?? [])
                .filter((s) => !HIDDEN_SETTING_KEYS.has(s.key))
                .map((s) => {
                  const currentValue = draftSettings[s.key] ?? s.value;
                  const isBooleanSetting = s.value === 'true' || s.value === 'false';
                  return (
                    <div key={s.key} className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-medium text-gray-700">
                          {s.description || s.key}
                        </span>
                        {INACTIVE_SETTING_KEYS.has(s.key) && (
                          <Badge variant="orange">{t('admin.ai.settingInactive')}</Badge>
                        )}
                      </div>
                      <span className="block font-mono text-[11px] text-gray-300">{s.key}</span>
                      {isBooleanSetting ? (
                        <Switch
                          checked={currentValue === 'true'}
                          onChange={(e) =>
                            setDraftSettings((prev) => ({
                              ...prev,
                              [s.key]: String(e.target.checked),
                            }))
                          }
                        />
                      ) : (
                        <Input
                          value={currentValue}
                          onChange={(e) =>
                            setDraftSettings((prev) => ({ ...prev, [s.key]: e.target.value }))
                          }
                        />
                      )}
                    </div>
                  );
                })}
            </div>
            <Button
              type="button"
              onClick={() => void saveSettings()}
              disabled={savingSetting || Object.keys(draftSettings).length === 0}
            >
              {t('action.save')}
            </Button>
          </div>
        </PermissionGate>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('admin.ai.usage')}</h2>
        <DataTable
          columns={usageColumns}
          data={usagePage?.content ?? []}
          labels={getTableLabels()}
          loading={usageLoading}
          emptyIcon="📊"
          storageKey="admin-ai-usage"
          serverSide
          searchValue={usageTable.search}
          onSearchChange={usageTable.setSearch}
          sort={usageTable.sort}
          onSortChange={usageTable.setSort}
          pagination={usageTable.paginationProps(usagePage)}
          rowKey="id"
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('admin.ai.events')}</h2>
        <DataTable
          columns={eventColumns}
          data={eventsPage?.content ?? []}
          labels={getTableLabels()}
          loading={eventsLoading}
          emptyIcon="🛡️"
          storageKey="admin-ai-events"
          serverSide
          searchValue={eventsTable.search}
          onSearchChange={eventsTable.setSearch}
          sort={eventsTable.sort}
          onSortChange={eventsTable.setSort}
          pagination={eventsTable.paginationProps(eventsPage)}
          rowKey="id"
        />
        {expanded && (
          <Card>
            <CardBody className="space-y-2">
              <p className="text-sm font-medium text-gray-900">{t('admin.ai.eventDetails')}</p>
              <p className="text-sm text-gray-600">{expanded.message}</p>
              <pre className="max-h-64 overflow-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
                {expanded.reasonCodes || '[]'}
              </pre>
              <pre className="max-h-80 overflow-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
                {expanded.rawJson || '—'}
              </pre>
            </CardBody>
          </Card>
        )}
      </section>
    </div>
  );
}
