import type { VehicleMake, VehicleMeta, VehicleModel, VehicleModelProfile, VehicleOption, VehicleVariant } from '@cars/types';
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

  modelProfile(makeId: string, modelId: string, modelName?: string) {
    const params = new URLSearchParams();
    if (modelName?.trim()) params.set('modelName', modelName.trim());
    const qs = params.toString();
    return apiClient.get<VehicleModelProfile>(
      `/vehicle/makes/${makeId}/models/${modelId}/profile${qs ? `?${qs}` : ''}`,
    );
  },

  meta() {
    return apiClient.get<VehicleMeta>('/vehicle/meta');
  },
};
