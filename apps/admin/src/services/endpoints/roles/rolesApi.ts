import { baseApi } from '@/services/baseApi';
import type { AdminPermissionDto, AdminRoleDto } from '@cars/types';

export interface CreateRolePayload {
  name: string;
  description?: string;
  permissionIds?: number[];
  /** Fallback when virtual IDs cannot be resolved — backend accepts permission keys */
  permissions?: string[];
}

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query<AdminRoleDto[], void>({
      query: () => '/admin/roles',
      providesTags: ['Roles'],
    }),
    getPermissions: builder.query<AdminPermissionDto[], void>({
      query: () => '/admin/permissions',
      providesTags: ['Permissions'],
    }),
    createPermissionsBatch: builder.mutation<AdminPermissionDto[], string[]>({
      query: (keys) => ({
        url: '/admin/permissions/batch',
        method: 'POST',
        body: { keys },
      }),
      invalidatesTags: ['Permissions'],
    }),
    createRole: builder.mutation<AdminRoleDto, CreateRolePayload>({
      query: (body) => ({ url: '/admin/roles', method: 'POST', body }),
      invalidatesTags: ['Roles'],
    }),
    updateRole: builder.mutation<AdminRoleDto, { id: number; body: CreateRolePayload }>({
      query: ({ id, body }) => ({ url: `/admin/roles/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Roles'],
    }),
    updateRolePermissions: builder.mutation<AdminRoleDto, { id: number; permissionIds: number[] }>({
      query: ({ id, permissionIds }) => ({
        url: `/admin/roles/${id}/permissions`,
        method: 'PUT',
        body: { permissionIds },
      }),
      invalidatesTags: ['Roles'],
    }),
    deleteRole: builder.mutation<void, { id: number; reassignRoleId?: number }>({
      query: ({ id, reassignRoleId }) => ({
        url: reassignRoleId
          ? `/admin/roles/${id}?reassignRoleId=${reassignRoleId}`
          : `/admin/roles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Roles', 'AdminStaff'],
    }),
  }),
});

export const {
  useGetRolesQuery,
  useGetPermissionsQuery,
  useCreatePermissionsBatchMutation,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useUpdateRolePermissionsMutation,
  useDeleteRoleMutation,
} = rolesApi;
