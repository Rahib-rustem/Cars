import { baseApi } from '@/services/baseApi';
import type {
  Page,
  VehicleCategoryAdmin,
  VehicleGenerationAdmin,
  VehicleMakeAdmin,
  VehicleModelAdmin,
  VehicleModelGroupAdmin,
  VehicleModificationAdmin,
  VehicleReferenceOptionAdmin,
  VehicleReferenceOptionType,
} from '@cars/types';

export interface VehicleMakePayload {
  name: string;
  slug?: string | null;
  logoUrl?: string | null;
  adCount?: number;
  popular?: boolean;
  sortOrder?: number;
}

export interface VehicleModelGroupPayload {
  makeId: number;
  name: string;
}

export interface VehicleModelPayload {
  makeId: number;
  modelGroupId?: number | null;
  name: string;
}

export interface VehicleGenerationPayload {
  modelId: number;
  name?: string | null;
  yearsLabel?: string | null;
  yearFrom?: number | null;
  yearTo?: number | null;
  photoUrl?: string | null;
  thumbnailUrl?: string | null;
}

export interface VehicleCategoryPayload {
  name: string;
  iconUrl?: string | null;
}

export interface VehicleReferenceOptionPayload {
  optionType: VehicleReferenceOptionType;
  name: string;
  hex?: string | null;
  dependentFields?: string[];
  sortOrder?: number;
}

export interface VehicleModificationPayload {
  generationId: number;
  categoryId?: number | null;
  optionName?: string | null;
  fuelTypeOptionId?: number | null;
  gearOptionId?: number | null;
  transmissionOptionId?: number | null;
  engineCapacityLiters?: number | null;
  engineVolumeCc?: number | null;
  powerHp?: number | null;
  seats?: number | null;
  doors?: number | null;
  photoUrl?: string | null;
  thumbnailUrl?: string | null;
}

export const vehicleCatalogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Makes
    getVehicleMakes: builder.query<
      Page<VehicleMakeAdmin>,
      { search?: string; page?: number; size?: number; sort?: string } | void
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/makes', params: params ?? {} }),
      providesTags: ['VehicleCatalog'],
    }),
    getVehicleMake: builder.query<VehicleMakeAdmin, number>({
      query: (id) => `/admin/vehicle-catalog/makes/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'VehicleCatalog', id: `make-${id}` }],
    }),
    createVehicleMake: builder.mutation<VehicleMakeAdmin, VehicleMakePayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/makes', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleMake: builder.mutation<VehicleMakeAdmin, { id: number; body: VehicleMakePayload }>({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/makes/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleMake: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/makes/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),

    // Model groups
    getVehicleModelGroups: builder.query<
      Page<VehicleModelGroupAdmin>,
      { makeId: number; page?: number; size?: number }
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/model-groups', params }),
      providesTags: ['VehicleCatalog'],
    }),
    createVehicleModelGroup: builder.mutation<VehicleModelGroupAdmin, VehicleModelGroupPayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/model-groups', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleModelGroup: builder.mutation<
      VehicleModelGroupAdmin,
      { id: number; body: VehicleModelGroupPayload }
    >({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/model-groups/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleModelGroup: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/model-groups/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),

    // Models
    getVehicleModels: builder.query<
      Page<VehicleModelAdmin>,
      { makeId: number; search?: string; page?: number; size?: number }
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/models', params }),
      providesTags: ['VehicleCatalog'],
    }),
    getVehicleModel: builder.query<VehicleModelAdmin, number>({
      query: (id) => `/admin/vehicle-catalog/models/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'VehicleCatalog', id: `model-${id}` }],
    }),
    createVehicleModel: builder.mutation<VehicleModelAdmin, VehicleModelPayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/models', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleModel: builder.mutation<VehicleModelAdmin, { id: number; body: VehicleModelPayload }>({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/models/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleModel: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/models/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),

    // Generations
    getVehicleGenerations: builder.query<
      Page<VehicleGenerationAdmin>,
      { modelId: number; page?: number; size?: number }
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/generations', params }),
      providesTags: ['VehicleCatalog'],
    }),
    createVehicleGeneration: builder.mutation<VehicleGenerationAdmin, VehicleGenerationPayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/generations', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleGeneration: builder.mutation<
      VehicleGenerationAdmin,
      { id: number; body: VehicleGenerationPayload }
    >({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/generations/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleGeneration: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/generations/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),

    // Categories
    getVehicleCategories: builder.query<
      Page<VehicleCategoryAdmin>,
      { search?: string; page?: number; size?: number } | void
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/categories', params: params ?? {} }),
      providesTags: ['VehicleCatalog'],
    }),
    createVehicleCategory: builder.mutation<VehicleCategoryAdmin, VehicleCategoryPayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/categories', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleCategory: builder.mutation<VehicleCategoryAdmin, { id: number; body: VehicleCategoryPayload }>({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/categories/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleCategory: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),

    // Reference options
    getVehicleReferenceOptions: builder.query<
      Page<VehicleReferenceOptionAdmin>,
      { type: VehicleReferenceOptionType; search?: string; page?: number; size?: number }
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/reference-options', params }),
      providesTags: ['VehicleCatalog'],
    }),
    createVehicleReferenceOption: builder.mutation<VehicleReferenceOptionAdmin, VehicleReferenceOptionPayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/reference-options', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleReferenceOption: builder.mutation<
      VehicleReferenceOptionAdmin,
      { id: number; body: VehicleReferenceOptionPayload }
    >({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/reference-options/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleReferenceOption: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/reference-options/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),

    // Modifications
    getVehicleModifications: builder.query<
      Page<VehicleModificationAdmin>,
      { generationId: number; page?: number; size?: number }
    >({
      query: (params) => ({ url: '/admin/vehicle-catalog/modifications', params }),
      providesTags: ['VehicleCatalog'],
    }),
    createVehicleModification: builder.mutation<VehicleModificationAdmin, VehicleModificationPayload>({
      query: (body) => ({ url: '/admin/vehicle-catalog/modifications', method: 'POST', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    updateVehicleModification: builder.mutation<
      VehicleModificationAdmin,
      { id: number; body: VehicleModificationPayload }
    >({
      query: ({ id, body }) => ({ url: `/admin/vehicle-catalog/modifications/${id}`, method: 'PUT', body }),
      invalidatesTags: ['VehicleCatalog'],
    }),
    deleteVehicleModification: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/vehicle-catalog/modifications/${id}`, method: 'DELETE' }),
      invalidatesTags: ['VehicleCatalog'],
    }),
  }),
});

export const {
  useGetVehicleMakesQuery,
  useGetVehicleMakeQuery,
  useCreateVehicleMakeMutation,
  useUpdateVehicleMakeMutation,
  useDeleteVehicleMakeMutation,
  useGetVehicleModelGroupsQuery,
  useCreateVehicleModelGroupMutation,
  useUpdateVehicleModelGroupMutation,
  useDeleteVehicleModelGroupMutation,
  useGetVehicleModelsQuery,
  useGetVehicleModelQuery,
  useCreateVehicleModelMutation,
  useUpdateVehicleModelMutation,
  useDeleteVehicleModelMutation,
  useGetVehicleGenerationsQuery,
  useCreateVehicleGenerationMutation,
  useUpdateVehicleGenerationMutation,
  useDeleteVehicleGenerationMutation,
  useGetVehicleCategoriesQuery,
  useCreateVehicleCategoryMutation,
  useUpdateVehicleCategoryMutation,
  useDeleteVehicleCategoryMutation,
  useGetVehicleReferenceOptionsQuery,
  useCreateVehicleReferenceOptionMutation,
  useUpdateVehicleReferenceOptionMutation,
  useDeleteVehicleReferenceOptionMutation,
  useGetVehicleModificationsQuery,
  useCreateVehicleModificationMutation,
  useUpdateVehicleModificationMutation,
  useDeleteVehicleModificationMutation,
} = vehicleCatalogApi;
