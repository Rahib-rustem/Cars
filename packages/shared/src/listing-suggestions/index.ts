import type { CarCondition, FuelType, Transmission } from '@cars/types';

export interface ListingSuggestionInput {
  make: string;
  model: string;
  year: string;
  condition?: CarCondition | '';
}

export interface ListingSuggestions {
  priceMin?: number;
  priceMax?: number;
  fuelType?: FuelType;
  transmission?: Transmission;
  description?: string;
}

const ELECTRIC_MAKES = ['tesla', 'byd', 'nio', 'rivian'];
const LUXURY_MAKES = ['bmw', 'mercedes', 'mercedes-benz', 'audi', 'porsche', 'lexus', 'land rover', 'range rover'];
const ECONOMY_MAKES = ['hyundai', 'kia', 'chevrolet', 'lada', 'daewoo', 'zaz'];

function normalizeMake(make: string): string {
  return make.trim().toLowerCase();
}

function ageYears(year: number): number {
  return Math.max(0, new Date().getFullYear() - year);
}

/** Heuristic suggestions from make/model/year — no external API required. */
export function getListingSuggestions(input: ListingSuggestionInput): ListingSuggestions {
  const make = normalizeMake(input.make);
  const model = input.model.trim();
  const year = Number(input.year);
  if (!make || !model || !year || Number.isNaN(year)) {
    return {};
  }

  const age = ageYears(year);
  const suggestions: ListingSuggestions = {};

  if (ELECTRIC_MAKES.some((m) => make.includes(m))) {
    suggestions.fuelType = 'ELECTRIC';
    suggestions.transmission = 'AUTOMATIC';
  } else if (make.includes('toyota') && model.toLowerCase().includes('prius')) {
    suggestions.fuelType = 'HYBRID';
    suggestions.transmission = 'CVT';
  } else {
    suggestions.fuelType = 'GASOLINE';
    suggestions.transmission = 'AUTOMATIC';
  }

  let base = 25_000;
  if (LUXURY_MAKES.some((m) => make.includes(m))) base = 45_000;
  if (ECONOMY_MAKES.some((m) => make.includes(m))) base = 12_000;
  if (suggestions.fuelType === 'ELECTRIC') base *= 1.4;

  const depreciation = Math.max(0.35, 1 - age * 0.08);
  const mid = Math.round(base * depreciation);
  suggestions.priceMin = Math.round(mid * 0.85);
  suggestions.priceMax = Math.round(mid * 1.15);

  const conditionLabel =
    input.condition === 'NEW'
      ? 'yeni'
      : input.condition === 'CERTIFIED_PRE_OWNED'
        ? 'sertifikatlı'
        : 'işlənmiş';

  suggestions.description =
    `${year} ${input.make.trim()} ${model} — ${conditionLabel} avtomobil. ` +
    `Yaxşı texniki vəziyyətdə, baxılmış, sənədlər qaydasındadır. ` +
    `Əlavə məlumat üçün zəng edin.`;

  return suggestions;
}
