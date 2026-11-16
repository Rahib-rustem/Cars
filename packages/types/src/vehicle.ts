export interface VehicleMakesGrouped {
  popular: VehicleMake[];
  other: VehicleMake[];
  totalCount: number;
}

export interface VehicleMake {
  id: string;
  name: string;
  logoUrl: string | null;
  modelCount: number;
  popular: boolean;
}

export interface VehicleModel {
  id: string;
  name: string;
}

export interface VehiclePickerModel extends VehicleModel {
  series: boolean;
  suggested: boolean;
  /** A search found this group through one of its models — that model's name (2026-11-16). */
  matchedModel?: string | null;
  /** A group's own models — for clients that search the list locally (mobile). */
  memberModels?: string[] | null;
}

export interface VehicleModelGroup {
  id: string | null;
  name: string | null;
  models: VehicleModel[];
}

export interface VehicleColor {
  id: string;
  name: string;
  hex: string;
}

export interface VehicleOption {
  id: string;
  name: string;
  iconUrl?: string | null;
}

export interface VehicleFuelType {
  id: string;
  name: string;
  dependentFields?: string[];
}

export interface VehicleMeta {
  categories: VehicleOption[];
  colors: VehicleColor[];
  years: number[];
  engineVolumes?: number[];
  fuelTypes: VehicleFuelType[];
  transmissions: VehicleOption[];
  gears?: VehicleOption[];
  markets?: VehicleOption[];
  extras?: VehicleOption[];
  seats?: VehicleOption[];
  source: string;
  fetchedAt: string;
}

export interface VehicleGeneration {
  id: string;
  name: string;
  yearsLabel: string;
  yearFrom?: number | null;
  yearTo?: number | null;
  photoUrl?: string | null;
  thumbnailUrl?: string | null;
}

export interface VehicleModification {
  id: string;
  label: string;
  optionName?: string | null;
  generationId?: string | null;
  generationName?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  fuelTypeId?: string | null;
  fuelTypeName?: string | null;
  fuelType?: string | null;
  gearId?: string | null;
  gearName?: string | null;
  transmissionId?: string | null;
  transmissionName?: string | null;
  transmission?: string | null;
  engineCapacityLiters?: number | null;
  engineVolumeCc?: number | null;
  powerHp?: number | null;
  seats?: number | null;
  /** Every seat count the source offers for this modification (sorted); [seats] when it offers one. */
  seatsOptions?: number[];
  doors?: number | null;
}

export interface VehicleModelProfile {
  makeId: string;
  modelId: string;
  years: number[];
  seats?: number[];
  doors?: number[];
  generations?: VehicleGeneration[];
  categories: VehicleOption[];
  fuelTypes?: VehicleFuelType[];
  gears?: VehicleOption[];
  transmissions?: VehicleOption[];
  modifications?: VehicleModification[];
  variants: VehicleVariant[];
}

export interface VehicleVariant {
  sourceFuelTypeId: string;
  sourceFuelTypeName: string;
  fuelType: string | null;
  engineVolume: number | null;
  power: number;
  batteryCapacity?: number | null;
  sourceTransmissionId?: string | null;
  sourceTransmissionName?: string | null;
  transmission?: string | null;
}

export interface VehicleProfileParams {
  modelName?: string;
  year?: number;
  generationId?: string;
  categoryId?: string;
  categoryName?: string;
  fuelTypeId?: string;
  gearId?: string;
  transmissionId?: string;
}
