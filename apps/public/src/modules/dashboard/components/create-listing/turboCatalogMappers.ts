import type { FuelType, Transmission } from '@cars/types';

export function mapTurboFuelName(name: string): FuelType | '' {
  const n = name.trim().toLowerCase();
  if (!n) return '';
  if (n.includes('benzin')) return 'GASOLINE';
  if (n.includes('dizel')) return 'DIESEL';
  if (n.includes('elektro')) return 'ELECTRIC';
  if (n.includes('plug-in')) return 'PLUG_IN_HYBRID';
  if (n.includes('hibrid')) return 'HYBRID';
  if (n.includes('qaz')) return 'LPG';
  if (n.includes('hidrogen')) return 'CNG';
  return '';
}

export function mapTurboTransmissionName(name: string): Transmission | '' {
  const n = name.trim().toLowerCase();
  if (!n) return '';
  if (n.includes('mexaniki') || n.includes('(mt)')) return 'MANUAL';
  if (n.includes('variator')) return 'CVT';
  if (n.includes('robot')) return 'SEMI_AUTOMATIC';
  if (n.includes('avtomat') || n.includes('(at)') || n.includes('dht') || n.includes('reduktor')) {
    return 'AUTOMATIC';
  }
  return '';
}
