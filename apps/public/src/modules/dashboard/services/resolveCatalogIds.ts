import { vehicleCatalogApi } from '../services/vehicleCatalogApi';

export async function resolveCatalogIds(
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
