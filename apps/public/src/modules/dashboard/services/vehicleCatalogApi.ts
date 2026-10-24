import type { VehicleMake, VehicleMakesGrouped, VehicleMeta, VehicleModel, VehicleModelGroup, VehicleModelProfile, VehicleOption, VehiclePickerModel, VehicleProfileParams, VehicleVariant } from '@cars/types';
import { apiClient } from '@/shared/libs/api';

let metaRequest: ReturnType<typeof apiClient.get<VehicleMeta>> | null = null;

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

  pickerModelsForMake(makeId: string, q?: string) {
    const params = new URLSearchParams();
    if (q?.trim()) params.set('q', q.trim());
    const query = params.toString();
    return apiClient.get<VehiclePickerModel[]>(
      `/vehicle/makes/${makeId}/picker-models${query ? `?${query}` : ''}`,
    );
  },

  modelGroupsForMake(makeId: string, q?: string) {
    const params = new URLSearchParams();
    if (q?.trim()) params.set('q', q.trim());
    const query = params.toString();
    return apiClient.get<VehicleModelGroup[]>(
      `/vehicle/makes/${makeId}/model-groups${query ? `?${query}` : ''}`,
    );
  },

  categoriesForModel(makeId: string, modelId: string, modelName?: string) {
    const params = new URLSearchParams();
    if (modelName?.trim()) params.set('modelName', modelName.trim());
    const encodedModelId = encodeURIComponent(modelId);
    return apiClient.get<VehicleOption[]>(
      `/vehicle/makes/${makeId}/models/${encodedModelId}/categories?${params}`,
    );
  },

  variantsForModel(makeId: string, modelId: string) {
    const encodedModelId = encodeURIComponent(modelId);
    return apiClient.get<VehicleVariant[]>(
      `/vehicle/makes/${makeId}/models/${encodedModelId}/variants`,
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
    const encodedModelId = encodeURIComponent(modelId);
    return apiClient.get<VehicleModelProfile>(
      `/vehicle/makes/${makeId}/models/${encodedModelId}/profile${query ? `?${query}` : ''}`,
    );
  },

  /**
   * Static reference lists (years, fuels, colours…). The create/edit view and its form each
   * loaded them — two requests per open (2026-10-23 audit). One shared request per page
   * session; a failed one is dropped so the next caller retries.
   */
  meta() {
    if (!metaRequest) {
      metaRequest = apiClient.get<VehicleMeta>('/vehicle/meta');
      metaRequest.catch(() => {
        metaRequest = null;
      });
    }
    return metaRequest;
  },
};
