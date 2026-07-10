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

export interface VehicleColor {
  id: string;
  name: string;
  hex: string;
}

export interface VehicleOption {
  id: string;
  name: string;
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
  source: string;
  fetchedAt: string;
}

export interface VehicleModelProfile {
  makeId: string;
  modelId: string;
  years: number[];
  seats?: number[];
  doors?: number[];
  categories: VehicleOption[];
  variants: VehicleVariant[];
}

export interface VehicleVariant {
  turboFuelTypeId: string;
  turboFuelTypeName: string;
  fuelType: string | null;
  engineVolume: number | null;
  power: number;
  batteryCapacity?: number | null;
  turboTransmissionId?: string | null;
  turboTransmissionName?: string | null;
  transmission?: string | null;
}
