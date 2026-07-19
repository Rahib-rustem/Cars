import { baseApi } from '@/services/baseApi';
import type { Page } from '@cars/types';

export type AiBillingStatus = 'ACTIVE' | 'PAST_DUE' | 'DISABLED' | 'UNKNOWN';
export type ListingTrust = 'UNTRUSTED' | 'TRUSTED';

export interface AiBillingAccount {
  provider: string;
  displayName: string;
  status: AiBillingStatus;
  lastPaymentAt: string | null;
  nextPaymentAt: string | null;
  billingPortalUrl: string | null;
  notes: string | null;
  updatedAt: string | null;
}

export interface AiServiceHealth {
  id: string;
  name: string;
  status: string;
  configured: boolean;
  callsMtd: number;
  costMtdUsd: number;
}

export interface AiDashboard {
  moderationEnabled: boolean;
  monthToDateSpendUsd: number;
  monthlyBudgetUsd: number;
  hardCapUsd: number;
  budgetWarning: boolean;
  hardCapReached: boolean;
  services: AiServiceHealth[];
  billingAccounts: AiBillingAccount[];
  usageByService: Array<{ service: string; calls: number; costUsd: number; successRate: number }>;
}

export interface AiSettingDto {
  key: string;
  value: string;
  description: string | null;
  updatedAt: string | null;
}

export interface AiUsageLogDto {
  id: number;
  service: string;
  feature: string;
  userId: number | null;
  tokensUsed: number | null;
  costUsd: number | null;
  success: boolean;
  createdAt: string;
}

export interface AiModerationEventDto {
  id: number;
  carId: number | null;
  userId: number | null;
  stage: string;
  decision: string;
  provider: string | null;
  tokensIn: number | null;
  tokensOut: number | null;
  costUsd: number | null;
  latencyMs: number | null;
  reasonCodes: string | null;
  message: string | null;
  rawJson: string | null;
  createdAt: string;
}

export const aiApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAiDashboard: builder.query<AiDashboard, void>({
      query: () => '/admin/ai/dashboard',
      providesTags: ['AiDashboard'],
    }),
    getAiBilling: builder.query<AiBillingAccount[], void>({
      query: () => '/admin/ai/billing',
      providesTags: ['AiBilling'],
    }),
    updateAiBilling: builder.mutation<
      AiBillingAccount,
      { provider: string; body: Partial<AiBillingAccount> & { status: AiBillingStatus } }
    >({
      query: ({ provider, body }) => ({
        url: `/admin/ai/billing/${provider}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['AiBilling', 'AiDashboard'],
    }),
    getAiSettings: builder.query<AiSettingDto[], void>({
      query: () => '/admin/ai/settings',
      providesTags: ['AiSettings'],
    }),
    updateAiSetting: builder.mutation<AiSettingDto, { key: string; value: string }>({
      query: ({ key, value }) => ({
        url: `/admin/ai/settings/${key}`,
        method: 'PUT',
        body: { value },
      }),
      invalidatesTags: ['AiSettings', 'AiDashboard'],
    }),
    getAiUsage: builder.query<Page<AiUsageLogDto>, { page?: number; size?: number; search?: string; sort?: string }>({
      query: (params) => ({ url: '/admin/ai/usage', params }),
      providesTags: ['AiUsage'],
    }),
    getAiEvents: builder.query<Page<AiModerationEventDto>, { page?: number; size?: number; search?: string; sort?: string; carId?: number }>({
      query: (params) => ({ url: '/admin/ai/events', params }),
      providesTags: ['AiEvents'],
    }),
    updateListingTrust: builder.mutation<
      { userId: number; listingTrust: ListingTrust },
      { userId: number; listingTrust: ListingTrust }
    >({
      query: ({ userId, listingTrust }) => ({
        url: `/admin/ai/users/${userId}/listing-trust`,
        method: 'PATCH',
        body: { listingTrust },
      }),
      invalidatesTags: ['Users', 'AiEvents'],
    }),
  }),
});

export const {
  useGetAiDashboardQuery,
  useGetAiBillingQuery,
  useUpdateAiBillingMutation,
  useGetAiSettingsQuery,
  useUpdateAiSettingMutation,
  useGetAiUsageQuery,
  useGetAiEventsQuery,
  useUpdateListingTrustMutation,
} = aiApi;
