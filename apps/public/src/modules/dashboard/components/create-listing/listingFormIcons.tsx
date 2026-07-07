import type { CarCondition, FuelType, Transmission } from '@cars/types';
import {
  BadgeCheckIcon,
  CarIcon,
  FuelIcon,
  GearIcon,
  ShieldIcon,
  SparkleIcon,
} from '@cars/ui/icons';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS, CONDITION_LABELS } from '@cars/shared';
import type { IconSelectOption } from '@cars/ui/icon-select';

const BODY_TYPES = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Cabrio', 'Station', 'Minivan', 'Pickup', 'Van'];

export function getConditionOptions(): IconSelectOption[] {
  return (Object.entries(CONDITION_LABELS) as [CarCondition, string][]).map(([value, label]) => ({
    value,
    label,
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

export function getFuelOptions(): IconSelectOption[] {
  return (Object.entries(FUEL_TYPE_LABELS) as [FuelType, string][]).map(([value, label]) => ({
    value,
    label,
    icon: value === 'ELECTRIC' || value === 'HYBRID' || value === 'PLUG_IN_HYBRID'
      ? <SparkleIcon size={18} />
      : <FuelIcon size={18} />,
  }));
}

export function getTransmissionOptions(): IconSelectOption[] {
  return (Object.entries(TRANSMISSION_LABELS) as [Transmission, string][]).map(([value, label]) => ({
    value,
    label,
    icon: <GearIcon size={18} />,
  }));
}
