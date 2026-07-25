import type { FuelType, Transmission, CarCondition } from '@cars/types';
import { getT, type TranslationKey } from './i18n';

export function fuelTypeKey(fuel: FuelType): TranslationKey {
  return `car.fuelType.${fuel}` as TranslationKey;
}

export function transmissionTypeKey(transmission: Transmission): TranslationKey {
  return `car.transmissionType.${transmission}` as TranslationKey;
}

export function conditionTypeKey(condition: CarCondition): TranslationKey {
  return `car.conditionType.${condition}` as TranslationKey;
}

/** AZ labels — SEO/schema fallback; UI should use t(fuelTypeKey(...)) instead. */
const tAz = getT('az');

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  GASOLINE: tAz(fuelTypeKey('GASOLINE')),
  DIESEL: tAz(fuelTypeKey('DIESEL')),
  ELECTRIC: tAz(fuelTypeKey('ELECTRIC')),
  HYBRID: tAz(fuelTypeKey('HYBRID')),
  PLUG_IN_HYBRID: tAz(fuelTypeKey('PLUG_IN_HYBRID')),
  LPG: tAz(fuelTypeKey('LPG')),
  CNG: tAz(fuelTypeKey('CNG')),
};

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  MANUAL: tAz(transmissionTypeKey('MANUAL')),
  AUTOMATIC: tAz(transmissionTypeKey('AUTOMATIC')),
  CVT: tAz(transmissionTypeKey('CVT')),
  SEMI_AUTOMATIC: tAz(transmissionTypeKey('SEMI_AUTOMATIC')),
};

export const CONDITION_LABELS: Record<CarCondition, string> = {
  NEW: tAz(conditionTypeKey('NEW')),
  USED: tAz(conditionTypeKey('USED')),
  CERTIFIED_PRE_OWNED: tAz(conditionTypeKey('CERTIFIED_PRE_OWNED')),
};
