import type { TranslationKey } from '@cars/shared/i18n';
import { t } from '@/shared/utils/t';

/** Canonical AZ messages sent to the API / shown to sellers (match backend RejectionReasons). */
export const REJECT_PRESET_MESSAGES = {
  NONCOMPLIANT_CONTENT: 'Tələblərə uyğun olmayan kontent paylaşımı',
  MIN_PHOTOS: 'Elanda minimum 3 şəkil olmalıdır (ön, arxa və salon).',
  PRICE_FULL: 'Qiymət sahəsində avtomobilin tam satış qiyməti göstərilməlidir.',
  DESCRIPTION_CONTACT: 'Təsvirdə mobil nömrə və ya digər əlaqə məlumatı ola bilməz.',
  FAKE_PHOTOS: 'Şəkillər tələblərə uyğun deyil (skrinşot, su nişanı, AI və ya saxta foto).',
} as const;

export type StandardRejectPresetId = keyof typeof REJECT_PRESET_MESSAGES;
export type RejectPresetId = StandardRejectPresetId | 'CUSTOM';

export const CUSTOM_REJECT_PRESET: RejectPresetId = 'CUSTOM';
export const DEFAULT_REJECT_PRESET: RejectPresetId = 'NONCOMPLIANT_CONTENT';

const LABEL_KEYS: Record<RejectPresetId, TranslationKey> = {
  NONCOMPLIANT_CONTENT: 'admin.mod.reject.preset.noncompliant',
  MIN_PHOTOS: 'admin.mod.reject.preset.minPhotos',
  PRICE_FULL: 'admin.mod.reject.preset.priceFull',
  DESCRIPTION_CONTACT: 'admin.mod.reject.preset.descriptionContact',
  FAKE_PHOTOS: 'admin.mod.reject.preset.fakePhotos',
  CUSTOM: 'admin.mod.reject.preset.custom',
};

export function getRejectPresetOptions(): { value: RejectPresetId; label: string }[] {
  return (Object.keys(LABEL_KEYS) as RejectPresetId[]).map((id) => ({
    value: id,
    label: t(LABEL_KEYS[id]),
  }));
}

export function resolveRejectReason(presetId: RejectPresetId, customReason: string): string {
  if (presetId === CUSTOM_REJECT_PRESET) {
    return customReason.trim();
  }
  return REJECT_PRESET_MESSAGES[presetId as StandardRejectPresetId];
}
