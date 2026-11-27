import type { CatalogApi } from '../api/catalogApi';

/**
 * Finds the catalog make and model ids for a saved listing's make/model names. Moved from
 * apps/public/src/modules/dashboard/services (2026-11-25); the catalog calls are now a parameter.
 *
 * @param vehicleCatalogApi - The catalog calls on the app's client.
 * @param make - Make name as stored on the listing.
 * @param model - Model name as stored on the listing.
 * @returns `{ makeId, modelId }`, or `null` when either is missing, unmatched or the lookup fails.
 *
 * @example
 * await resolveCatalogIds(catalog, 'Kia', 'Rio'); // { makeId: '8', modelId: '119' }
 */
export async function resolveCatalogIds(
  vehicleCatalogApi: CatalogApi,
  make: string,
  model: string,
): Promise<{ makeId: string; modelId: string } | null> {
  const makeName = make.trim();
  const modelName = model.trim();
  if (!makeName || !modelName) return null;

  try {
    const makesRes = await vehicleCatalogApi.searchMakes(makeName, 20);
    const makeMatch = makesRes.data.find(
      (m) => m.name.toLowerCase() === makeName.toLowerCase(),
    ) ?? makesRes.data[0];
    if (!makeMatch) return null;

    const modelsRes = await vehicleCatalogApi.modelsForMake(makeMatch.id, modelName, 30);
    const modelMatch = modelsRes.data.find(
      (m) => m.name.toLowerCase() === modelName.toLowerCase(),
    ) ?? modelsRes.data[0];
    if (!modelMatch) return null;

    return { makeId: makeMatch.id, modelId: modelMatch.id };
  } catch {
    return null;
  }
}
