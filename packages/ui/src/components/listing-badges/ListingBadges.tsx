'use client';

import {
  LISTING_BADGE_KEYS,
  LISTING_BADGE_PICKER_KEYS,
  LISTING_BADGE_LABEL_KEYS,
  LISTING_BADGE_VARIANTS,
  isSalonBadgeActive,
  type ListingBadgeKey,
  type ListingBadgeValues,
} from '@cars/shared/listing-badges';
import { Badge } from '../Badge';
import { Checkbox } from '../Checkbox';
import { Input } from '../Input';
import {
  BadgeCheckIcon,
  BuildingIcon,
  CalendarIcon,
  DollarIcon,
  RefreshIcon,
  ShieldIcon,
} from '../icons';
import { cn } from '../../cn';

const BADGE_ICON_COMPONENTS = {
  isOfficial: BadgeCheckIcon,
  hasShowroom: BuildingIcon,
  vinVerified: ShieldIcon,
  availableByOrder: CalendarIcon,
  barterPossible: RefreshIcon,
  creditAvailable: DollarIcon,
} as const;

export interface ListingBadgePickerProps {
  value: ListingBadgeValues;
  onChange: (patch: Partial<ListingBadgeValues>) => void;
  getLabel: (key: ListingBadgeKey) => string;
  title?: string;
  creditRateLabel?: string;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
}

/** Toggle listing feature badges (with icons) — used in create/edit forms. */
export function ListingBadgePicker({
  value,
  onChange,
  getLabel,
  title,
  creditRateLabel,
  disabled,
  className,
  compact,
}: ListingBadgePickerProps) {
  return (
    <div className={cn(compact ? 'space-y-2' : 'space-y-3', className)}>
      {title && (
        <p className={cn('font-medium text-gray-700', compact ? 'text-xs' : 'text-sm')}>{title}</p>
      )}
      <div className={cn('grid gap-2', compact ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        {LISTING_BADGE_PICKER_KEYS.map((key) => {
          const checked = Boolean(value[key]);
          const Icon = BADGE_ICON_COMPONENTS[key];
          const iconSize = compact ? 14 : 18;
          return (
            <label
              key={key}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-lg border transition-colors',
                compact ? 'p-2' : 'gap-3 p-3',
                checked ? 'border-primary-200 bg-primary-50/50' : 'border-gray-200 hover:bg-gray-50',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <Checkbox
                checked={checked}
                disabled={disabled}
                onChange={(e) => onChange({ [key]: e.target.checked })}
                className="shrink-0"
              />
              <span className={cn('shrink-0', checked ? 'text-primary-600' : 'text-gray-400')}>
                <Icon size={iconSize} />
              </span>
              <span className={cn('text-gray-800', compact ? 'text-xs' : 'text-sm')}>{getLabel(key)}</span>
            </label>
          );
        })}
      </div>

      {value.creditAvailable && creditRateLabel && (
        <Input
          label={creditRateLabel}
          type="number"
          placeholder="12"
          min={0}
          max={100}
          value={value.creditRate != null ? String(value.creditRate) : ''}
          onChange={(e) =>
            onChange({ creditRate: e.target.value === '' ? null : Number(e.target.value) })
          }
          disabled={disabled}
          className={compact ? 'h-8 py-1' : undefined}
        />
      )}
    </div>
  );
}

export interface ListingFeatureBadgesProps {
  car: ListingBadgeValues;
  getLabel: (key: ListingBadgeKey) => string;
  /** On detail pages, showroom badge only when dealer is verified. */
  requireVerifiedDealerForShowroom?: boolean;
  className?: string;
}

function formatCreditLabel(base: string, rate: number | null | undefined): string {
  if (rate == null || Number.isNaN(rate)) return base;
  return `${base} · ${rate}%`;
}

/** Read-only badge chips with icons — used on listing cards and detail pages. */
export function ListingFeatureBadges({
  car,
  getLabel,
  requireVerifiedDealerForShowroom = true,
  className,
}: ListingFeatureBadgesProps) {
  const visible = LISTING_BADGE_KEYS.filter((key) => {
    if (key === 'hasShowroom') {
      return requireVerifiedDealerForShowroom
        ? isSalonBadgeActive(car)
        : Boolean(car.hasShowroom) || isSalonBadgeActive(car);
    }
    return Boolean(car[key]);
  });

  if (visible.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {visible.map((key) => {
        const Icon = BADGE_ICON_COMPONENTS[key];
        const label =
          key === 'creditAvailable'
            ? formatCreditLabel(getLabel(key), car.creditRate)
            : getLabel(key);
        return (
          <Badge
            key={key}
            variant={LISTING_BADGE_VARIANTS[key]}
            icon={<Icon size={18} />}
          >
            {label}
          </Badge>
        );
      })}
    </div>
  );
}

/** Card overlay icons — turbo.az style (circles on photo, tooltip = full label). */
const CARD_ICON_KEYS = [
  'barterPossible',
  'creditAvailable',
  'hasShowroom',
  'availableByOrder',
  'isOfficial',
  'vinVerified',
] as const satisfies readonly ListingBadgeKey[];

const CARD_ICON_SURFACE: Record<(typeof CARD_ICON_KEYS)[number], string> = {
  barterPossible: 'bg-emerald-500 text-white shadow-sm',
  creditAvailable: 'bg-amber-400 text-white shadow-sm',
  hasShowroom: 'bg-emerald-600 text-white shadow-sm',
  availableByOrder: 'bg-violet-600 text-white shadow-sm',
  isOfficial: 'bg-emerald-700 text-white shadow-sm',
  vinVerified: 'bg-slate-700 text-white shadow-sm',
};

export interface ListingCardFeatureIconsProps {
  car: ListingBadgeValues;
  getLabel: (key: ListingBadgeKey) => string;
  requireVerifiedDealerForShowroom?: boolean;
  className?: string;
}

export function ListingCardFeatureIcons({
  car,
  getLabel,
  requireVerifiedDealerForShowroom = true,
  className,
}: ListingCardFeatureIconsProps) {
  const icons = CARD_ICON_KEYS.filter((key) => {
    if (key === 'hasShowroom') {
      return requireVerifiedDealerForShowroom
        ? isSalonBadgeActive(car)
        : Boolean(car.hasShowroom) || isSalonBadgeActive(car);
    }
    return Boolean(car[key]);
  });

  if (icons.length === 0) return null;

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      {icons.map((key) => {
        const Icon = BADGE_ICON_COMPONENTS[key];
        const label =
          key === 'creditAvailable'
            ? formatCreditLabel(getLabel(key), car.creditRate)
            : getLabel(key);
        return (
          <span
            key={key}
            title={label}
            aria-label={label}
            className={cn(
              'group/badge relative inline-flex h-6 w-6 items-center justify-center rounded-full',
              CARD_ICON_SURFACE[key],
            )}
          >
            {key === 'creditAvailable' ? (
              <span className="text-[10px] font-bold leading-none" aria-hidden>
                %
              </span>
            ) : key === 'vinVerified' ? (
              <span className="text-[8px] font-bold leading-none tracking-tight" aria-hidden>
                VIN
              </span>
            ) : (
              <Icon size={12} strokeWidth={2.5} aria-hidden />
            )}
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 top-[calc(100%+4px)] z-30 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-[10px] font-medium text-white opacity-0 shadow-md transition-opacity group-hover/badge:opacity-100"
            >
              {label}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** Map i18n translation keys to labels for picker/display. */
export function listingBadgeLabelResolver<T extends string>(
  translate: (key: T) => string,
): (key: ListingBadgeKey) => string {
  return (key) => translate(LISTING_BADGE_LABEL_KEYS[key] as T);
}
