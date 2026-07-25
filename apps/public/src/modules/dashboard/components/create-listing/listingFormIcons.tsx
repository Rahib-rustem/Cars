import type { CarCondition, FuelType, Transmission } from '@cars/types';
import {
  BadgeCheckIcon,
  CarIcon,
  FuelIcon,
  GearIcon,
  ShieldIcon,
  SparkleIcon,
} from '@cars/ui/icons';
import {
  CONDITION_LABELS,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  conditionTypeKey,
  fuelTypeKey,
  transmissionTypeKey,
} from '@cars/shared';
import type { TranslationKey } from '@cars/shared/i18n';
import type { IconSelectOption } from '@cars/ui/icon-select';

const BODY_TYPES = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Cabrio', 'Station', 'Minivan', 'Pickup', 'Van'];

type TFn = (key: TranslationKey) => string;

export function getConditionOptions(t: TFn): IconSelectOption[] {
  return (Object.keys(CONDITION_LABELS) as CarCondition[]).map((value) => ({
    value,
    label: t(conditionTypeKey(value)),
    icon: value === 'NEW' ? <BadgeCheckIcon size={18} /> : value === 'CERTIFIED_PRE_OWNED' ? <ShieldIcon size={18} /> : <CarIcon size={18} />,
  }));
}

export function getBodyTypeOptions(): IconSelectOption[] {
  return BODY_TYPES.map((b) => ({
    value: b,
    label: b,
    icon: <CarIcon size={18} />,
  }));
}

export function getFuelOptions(t: TFn): IconSelectOption[] {
  return (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((value) => ({
    value,
    label: t(fuelTypeKey(value)),
    icon: value === 'ELECTRIC' || value === 'HYBRID' || value === 'PLUG_IN_HYBRID'
      ? <SparkleIcon size={18} />
      : <FuelIcon size={18} />,
  }));
}

export function getTransmissionOptions(t: TFn): IconSelectOption[] {
  return (Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((value) => ({
    value,
    label: t(transmissionTypeKey(value)),
    icon: <GearIcon size={18} />,
  }));
}
