import type { VehicleMake, VehicleMakesGrouped, VehicleMeta, VehicleModel, VehicleModelProfile, VehicleOption, VehicleProfileParams, VehicleVariant } from '@cars/types';
import { apiClient } from '@/shared/libs/api';

export const vehicleCatalogApi = {
  searchMakes(q?: string, limit = 24) {
    const params = new URLSearchParams();
    if (q?.trim()) params.set('q', q.trim());
    params.set('limit', String(limit));
    return apiClient.get<VehicleMake[]>(`/vehicle/makes?${params}`);
  },

  popularMakes() {
    return apiClient.get<VehicleMake[]>('/vehicle/makes/popular');
  },

  groupedMakes() {
    return apiClient.get<VehicleMakesGrouped>('/vehicle/makes/grouped');
  },

  modelsForMake(makeId: string, q?: string, limit = 60) {
    const params = new URLSearchParams();
    if (q?.trim()) params.set('q', q.trim());
    params.set('limit', String(limit));
    return apiClient.get<VehicleModel[]>(`/vehicle/makes/${makeId}/models?${params}`);
  },

  categoriesForModel(makeId: string, modelId: string, modelName?: string) {
    const params = new URLSearchParams();
    if (modelName?.trim()) params.set('modelName', modelName.trim());
    return apiClient.get<VehicleOption[]>(
      `/vehicle/makes/${makeId}/models/${modelId}/categories?${params}`,
    );
  },

  variantsForModel(makeId: string, modelId: string) {
    return apiClient.get<VehicleVariant[]>(
      `/vehicle/makes/${makeId}/models/${modelId}/variants`,
    );
  },

  modelProfile(makeId: string, modelId: string, params: VehicleProfileParams = {}) {
    const qs = new URLSearchParams();
    if (params.modelName?.trim()) qs.set('modelName', params.modelName.trim());
    if (params.year != null) qs.set('year', String(params.year));
    if (params.generationId) qs.set('generationId', params.generationId);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.categoryName) qs.set('categoryName', params.categoryName);
    if (params.fuelTypeId) qs.set('fuelTypeId', params.fuelTypeId);
    if (params.gearId) qs.set('gearId', params.gearId);
    if (params.transmissionId) qs.set('transmissionId', params.transmissionId);
    const query = qs.toString();
    return apiClient.get<VehicleModelProfile>(
      `/vehicle/makes/${makeId}/models/${modelId}/profile${query ? `?${query}` : ''}`,
    );
  },

  meta() {
    return apiClient.get<VehicleMeta>('/vehicle/meta');
  },
};
