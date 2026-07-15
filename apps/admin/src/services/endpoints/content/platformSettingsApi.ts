import { baseApi } from '@/services/baseApi';
import type { PlatformSettingDto } from '@cars/types';

export const platformSettingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPlatformSettings: builder.query<PlatformSettingDto[], void>({
      query: () => '/admin/platform-settings',
      providesTags: ['PlatformSettings'],
    }),
    updatePlatformSetting: builder.mutation<PlatformSettingDto, { key: string; value: string }>({
      query: ({ key, value }) => ({
        url: `/admin/platform-settings/${key}`,
        method: 'PUT',
        body: { value },
      }),
      invalidatesTags: ['PlatformSettings'],
    }),
  }),
});

export const {
  useGetPlatformSettingsQuery,
  useUpdatePlatformSettingMutation,
} = platformSettingsApi;
