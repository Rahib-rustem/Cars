import { baseApi } from '@/services/baseApi';
import type { AdminStaffDto, CreateAdminStaffRequest, UpdateAdminStaffRequest } from '@cars/types';

export const adminStaffApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminStaff: builder.query<AdminStaffDto[], void>({
      query: () => '/admin/admin-users',
      providesTags: ['AdminStaff'],
    }),
    createAdminStaff: builder.mutation<AdminStaffDto, CreateAdminStaffRequest>({
      query: (body) => ({ url: '/admin/admin-users/with-role', method: 'POST', body }),
      invalidatesTags: ['AdminStaff'],
    }),
    updateAdminStaff: builder.mutation<AdminStaffDto, { id: number; body: UpdateAdminStaffRequest }>({
      query: ({ id, body }) => ({ url: `/admin/admin-users/${id}`, method: 'PUT', body }),
      invalidatesTags: ['AdminStaff'],
    }),
    assignAdminRole: builder.mutation<AdminStaffDto, { id: number; roleId: number | null }>({
      query: ({ id, roleId }) => ({
        url: `/admin/admin-users/${id}/assign-role`,
        method: 'POST',
        body: { roleId },
      }),
      invalidatesTags: ['AdminStaff'],
    }),
    deleteAdminStaff: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/admin-users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminStaff', 'Roles'],
    }),
  }),
});

export const {
  useGetAdminStaffQuery,
  useCreateAdminStaffMutation,
  useUpdateAdminStaffMutation,
  useAssignAdminRoleMutation,
  useDeleteAdminStaffMutation,
} = adminStaffApi;
