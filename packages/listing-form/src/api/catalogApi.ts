import type { VehicleMake, VehicleMakesGrouped, VehicleMeta, VehicleModel, VehicleModelGroup, VehicleModelProfile, VehicleOption, VehiclePickerModel, VehicleProfileParams, VehicleVariant } from '@cars/types';
import type { ListingFormHttp } from './http';

/**
 * Builds the vehicle-catalog read calls (makes → models → categories/variants → profile, plus the
 * static `meta` lists) on top of an app's HTTP client. Moved unchanged from
 * `apps/public/src/modules/dashboard/services/vehicleCatalogApi.ts` (2026-11-25); only the client
 * became a parameter. Prefer {@link catalogApiFor}, which keeps one instance per client.
 *
 * @param http - The app's configured client (base URL `/api`, cookies, CSRF).
 * @returns The catalog calls; each returns the axios response, as before.
 *
 * @example
 * const catalog = createCatalogApi(apiClient);
 * const { data: makes } = await catalog.searchMakes('toy'); // GET /vehicle/makes?q=toy&limit=24
 */
export function createCatalogApi(http: ListingFormHttp) {
  let metaRequest: ReturnType<typeof http.get<VehicleMeta>> | null = null;

  return {
    searchMakes(q?: string, limit = 24) {
      const params = new URLSearchParams();
      if (q?.trim()) params.set('q', q.trim());
      params.set('limit', String(limit));
      return http.get<VehicleMake[]>(`/vehicle/makes?${params}`);
    },

    popularMakes() {
      return http.get<VehicleMake[]>('/vehicle/makes/popular');
    },

    groupedMakes() {
      return http.get<VehicleMakesGrouped>('/vehicle/makes/grouped');
    },

    modelsForMake(makeId: string, q?: string, limit = 60) {
      const params = new URLSearchParams();
      if (q?.trim()) params.set('q', q.trim());
      params.set('limit', String(limit));
      return http.get<VehicleModel[]>(`/vehicle/makes/${makeId}/models?${params}`);
    },

    pickerModelsForMake(makeId: string, q?: string) {
      const params = new URLSearchParams();
      if (q?.trim()) params.set('q', q.trim());
      const query = params.toString();
      return http.get<VehiclePickerModel[]>(
        `/vehicle/makes/${makeId}/picker-models${query ? `?${query}` : ''}`,
      );
    },

    modelGroupsForMake(makeId: string, q?: string) {
      const params = new URLSearchParams();
      if (q?.trim()) params.set('q', q.trim());
      const query = params.toString();
      return http.get<VehicleModelGroup[]>(
        `/vehicle/makes/${makeId}/model-groups${query ? `?${query}` : ''}`,
      );
    },

    categoriesForModel(makeId: string, modelId: string, modelName?: string) {
      const params = new URLSearchParams();
      if (modelName?.trim()) params.set('modelName', modelName.trim());
      const encodedModelId = encodeURIComponent(modelId);
      return http.get<VehicleOption[]>(
        `/vehicle/makes/${makeId}/models/${encodedModelId}/categories?${params}`,
      );
    },

    variantsForModel(makeId: string, modelId: string) {
      const encodedModelId = encodeURIComponent(modelId);
      return http.get<VehicleVariant[]>(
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
      return http.get<VehicleModelProfile>(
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
        metaRequest = http.get<VehicleMeta>('/vehicle/meta');
        metaRequest.catch(() => {
          metaRequest = null;
        });
      }
      return metaRequest;
    },
  };
}

/** The catalog calls bound to one HTTP client — see {@link createCatalogApi}. */
export type CatalogApi = ReturnType<typeof createCatalogApi>;

const catalogByHttp = new WeakMap<ListingFormHttp, CatalogApi>();

/**
 * The single catalog instance for a client. The app's own module and the form's components both
 * go through here, so they share one `meta()` request per page session — exactly as when the
 * form imported the app's module directly.
 *
 * @param http - The app's configured client.
 * @returns The same {@link CatalogApi} object on every call with the same client.
 *
 * @example
 * catalogApiFor(apiClient) === catalogApiFor(apiClient); // true
 */
export function catalogApiFor(http: ListingFormHttp): CatalogApi {
  let api = catalogByHttp.get(http);
  if (!api) {
    api = createCatalogApi(http);
    catalogByHttp.set(http, api);
  }
  return api;
}
