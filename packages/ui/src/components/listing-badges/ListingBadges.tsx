'use client';

import {
  LISTING_BADGE_KEYS,
  LISTING_BADGE_PICKER_KEYS,
  LISTING_BADGE_LABEL_KEYS,
  LISTING_BADGE_VARIANTS,
  LISTING_BADGES_ORDER_ENABLED,
  LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED,
  isSalonBadgeActive,
  type ListingBadgeKey,
  type ListingBadgeValues,
} from '@cars/shared/listing-badges';
import { Badge } from '../Badge';
import { Checkbox } from '../Checkbox';
import { Input } from '../Input';
import {
  AlertIcon,
  BadgeCheckIcon,
  BuildingIcon,
  CalendarIcon,
  PercentIcon,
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
  creditAvailable: PercentIcon,
  forParts: AlertIcon,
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
  /** Keys hidden from the picker (e.g. Sifarişlə unless salon is active). */
  hiddenKeys?: readonly ListingBadgeKey[];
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
  hiddenKeys = [],
}: ListingBadgePickerProps) {
  const visibleKeys = LISTING_BADGE_PICKER_KEYS.filter((key) => !hiddenKeys.includes(key));

  return (
    <div className={cn(compact ? 'space-y-2' : 'space-y-3', className)}>
      {title && (
        <p className={cn('font-medium text-gray-700', compact ? 'text-xs' : 'text-sm')}>{title}</p>
      )}
      <div className={cn('grid gap-2', compact ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        {visibleKeys.map((key) => {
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
  // Card/detail titles are "Kreditlə" without rate; rate stays a form field only
  void rate;
  return base;
}

function isBadgeActive(
  car: ListingBadgeValues,
  key: ListingBadgeKey,
  requireVerifiedDealerForShowroom: boolean,
): boolean {
  if (key === 'isOfficial' || key === 'hasShowroom') {
    if (!LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED) return false;
  }
  if (key === 'availableByOrder' && !LISTING_BADGES_ORDER_ENABLED) return false;
  if (key === 'hasShowroom') {
    // “Sifarişlə” and “Salon” labels never appear together
    if (LISTING_BADGES_ORDER_ENABLED && car.availableByOrder) return false;
    return requireVerifiedDealerForShowroom
      ? isSalonBadgeActive(car)
      : Boolean(car.hasShowroom) || isSalonBadgeActive(car);
  }
  return Boolean(car[key]);
}

/** Read-only badge chips with icons — used on listing cards and detail pages. */
export function ListingFeatureBadges({
  car,
  getLabel,
  requireVerifiedDealerForShowroom = true,
  className,
}: ListingFeatureBadgesProps) {
  const visible = LISTING_BADGE_KEYS.filter((key) =>
    isBadgeActive(car, key, requireVerifiedDealerForShowroom),
  );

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
          <Badge key={key} variant={LISTING_BADGE_VARIANTS[key]} icon={<Icon size={18} />}>
            {label}
          </Badge>
        );
      })}
    </div>
  );
}

/** Compact markers on cards — commercial status badges remain text for clarity. */
const CARD_ICON_KEYS = ['barterPossible', 'creditAvailable', 'vinVerified'] as const satisfies readonly ListingBadgeKey[];

const CARD_TEXT_KEYS = ['forParts', 'isOfficial', 'hasShowroom', 'availableByOrder'] as const satisfies readonly ListingBadgeKey[];

const CARD_ICON_SURFACE: Record<(typeof CARD_ICON_KEYS)[number], string> = {
  barterPossible: 'bg-emerald-500 text-white',
  creditAvailable: 'bg-amber-500 text-white',
  vinVerified: 'bg-slate-700 text-white',
};

const CARD_TEXT_SURFACE: Record<(typeof CARD_TEXT_KEYS)[number], string> = {
  forParts: 'bg-red-600 text-white',
  isOfficial: 'bg-emerald-700 text-white',
  // teal-700, not emerald-700: isOfficial already owns emerald-700, and both badges can
  // render side-by-side (see textBadges.slice(0, 2) below) — reusing the same shade would
  // make two different badges indistinguishable. teal-700 passes the same contrast fix
  // (5.47:1 vs emerald-600's 3.77:1) while staying visually distinct.
  hasShowroom: 'bg-teal-700 text-white',
  availableByOrder: 'bg-violet-600 text-white',
};

export interface ListingCardFeatureIconsProps {
  car: ListingBadgeValues;
  getLabel: (key: ListingBadgeKey) => string;
  requireVerifiedDealerForShowroom?: boolean;
  display?: 'all' | 'icons' | 'text';
  className?: string;
}

/** Accessible hover/focus tooltip — grows right so card overflow does not clip the label. */
function BadgeTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className={cn(
        'pointer-events-none absolute left-0 top-full z-50 mt-1.5',
        'whitespace-nowrap rounded-md bg-slate-900 px-2 py-1',
        'text-[11px] font-medium leading-none text-white shadow-lg',
        'opacity-0 transition-opacity duration-150 group-hover/badge:opacity-100',
        // caret under the icon (not under the middle of a long label)
        'after:absolute after:bottom-full after:left-2 after:border-4',
        'after:border-transparent after:border-b-slate-900',
      )}
    >
      {label}
    </span>
  );
}

export function ListingCardFeatureIcons({
  car,
  getLabel,
  requireVerifiedDealerForShowroom = true,
  display = 'all',
  className,
}: ListingCardFeatureIconsProps) {
  const textBadges =
    display === 'icons'
      ? []
      : CARD_TEXT_KEYS
          .filter((key) => isBadgeActive(car, key, requireVerifiedDealerForShowroom))
          .slice(0, 2);
  const iconBadges =
    display === 'text'
      ? []
      : CARD_ICON_KEYS.filter((key) =>
          isBadgeActive(car, key, requireVerifiedDealerForShowroom),
        );

  if (textBadges.length === 0 && iconBadges.length === 0) return null;

  return (
    <div className={cn('flex max-w-full flex-wrap items-center gap-1', className)}>
      {textBadges.map((key) => {
        const label = getLabel(key);
        return (
          <span
            key={key}
            className={cn(
              'inline-flex h-6 items-center rounded-md px-1.5 text-xs font-semibold leading-none tracking-wide',
              CARD_TEXT_SURFACE[key],
            )}
          >
            {label}
          </span>
        );
      })}

      {iconBadges.map((key) => {
        const Icon = BADGE_ICON_COMPONENTS[key];
        const label =
          key === 'creditAvailable'
            ? formatCreditLabel(getLabel(key), car.creditRate)
            : getLabel(key);
        return (
          <span
            key={key}
            aria-label={label}
            className={cn(
              'group/badge relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
              CARD_ICON_SURFACE[key],
            )}
          >
            {key === 'creditAvailable' ? (
              <span className="text-[9px] font-bold leading-none" aria-hidden>
                %
              </span>
            ) : key === 'vinVerified' ? (
              <span className="text-[7px] font-bold leading-none tracking-tight" aria-hidden>
                VIN
              </span>
            ) : (
              <Icon size={10} strokeWidth={2.5} aria-hidden />
            )}
            <BadgeTooltip label={label} />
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
