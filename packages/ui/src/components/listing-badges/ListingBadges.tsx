'use client';

import { useState, type ReactNode } from 'react';
import {
  LISTING_BADGE_KEYS,
  LISTING_BADGE_PICKER_KEYS,
  LISTING_BADGE_LABEL_KEYS,
  LISTING_BADGE_HINT_KEYS,
  LISTING_BADGE_VARIANTS,
  LISTING_BADGES_ORDER_ENABLED,
  isOfficialBadgeActive,
  isOrderBadgeActive,
  isSalonBadgeActive,
  type ListingBadgeKey,
  type ListingBadgeValues,
} from '@cars/shared/listing-badges';
import { Badge } from '../Badge';
import { Checkbox } from '../Checkbox';
import { Input } from '../Input';
import { StarburstBadge } from './StarburstBadge';
import { RibbonBadge } from './RibbonBadge';
import {
  AlertIcon,
  BadgeCheckIcon,
  BuildingIcon,
  CalendarIcon,
  CarSolidIcon,
  ClockIcon,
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
  /**
   * Keys that can't be turned ON right now, with the reason (e.g. Sifarişlə until the price is
   * filled). The reason appears only once the user tries to tick the key — not as standing
   * noise under the grid. An already-checked key stays un-checkable.
   */
  lockedKeys?: Partial<Record<ListingBadgeKey, string>>;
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
  lockedKeys = {},
}: ListingBadgePickerProps) {
  const visibleKeys = LISTING_BADGE_PICKER_KEYS.filter((key) => !hiddenKeys.includes(key));
  // Which locked key the user last tried to tick — its reason shows until the lock lifts.
  const [triedLocked, setTriedLocked] = useState<ListingBadgeKey | null>(null);
  const lockedReasons = visibleKeys
    .filter((key) => key === triedLocked && lockedKeys[key] && !value[key])
    .map((key) => ({ key, reason: lockedKeys[key] as string }));

  return (
    <div className={cn(compact ? 'space-y-2' : 'space-y-3', className)}>
      {title && (
        <p className={cn('font-medium text-gray-700', compact ? 'text-xs' : 'text-sm')}>{title}</p>
      )}
      <div className={cn('grid gap-2', compact ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        {visibleKeys.map((key) => {
          const checked = Boolean(value[key]);
          const locked = Boolean(lockedKeys[key]) && !checked;
          const keyDisabled = Boolean(disabled);
          const Icon = BADGE_ICON_COMPONENTS[key];
          const iconSize = compact ? 14 : 18;
          return (
            <label
              key={key}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-lg border transition-colors',
                compact ? 'p-2' : 'gap-3 p-3',
                checked ? 'border-primary-200 bg-primary-50/50' : 'border-gray-200 hover:bg-gray-50',
                keyDisabled && 'cursor-not-allowed opacity-60 hover:bg-transparent',
                locked && 'cursor-not-allowed hover:bg-transparent',
              )}
            >
              {/* Locked ≠ disabled: a disabled input swallows the click, so the user would never
                  learn why. aria-disabled keeps it announced as unavailable while the click
                  reveals the reason instead of toggling. */}
              <Checkbox
                checked={checked}
                disabled={keyDisabled}
                aria-disabled={locked || undefined}
                aria-describedby={locked && triedLocked === key ? `listing-badge-locked-${key}` : undefined}
                onChange={(e) => {
                  if (locked) {
                    setTriedLocked(key);
                    return;
                  }
                  onChange({ [key]: e.target.checked });
                }}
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

      {lockedReasons.map(({ key, reason }) => (
        <p key={key} id={`listing-badge-locked-${key}`} role="status" className="text-xs text-amber-700">
          {reason}
        </p>
      ))}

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
  if (key === 'isOfficial') return isOfficialBadgeActive(car);
  if (key === 'availableByOrder') return isOrderBadgeActive(car);
  if (key === 'hasShowroom') {
    if (car.isOfficial) return false;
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

/** Compact markers on cards — commercial status badges remain text for clarity. forParts
 * ("Qəzalı") moved here from the text/sticker group — istifadəçi: "Damaged talon over image
 * ... it can be danger icon and danger color" (a plain red pill in the same bottom-right
 * slot as Salon/Sifarişlə read as a loud sticker; the external reference marketplace and
 * every other researched platform badge accident/damage status directly on the card too,
 * but as a small marker,
 * never a sticker — see the accident-display research this was based on). */
const CARD_ICON_KEYS = ['forParts', 'barterPossible', 'creditAvailable', 'vinVerified'] as const satisfies readonly ListingBadgeKey[];

const CARD_TEXT_KEYS = ['isOfficial', 'hasShowroom', 'availableByOrder'] as const satisfies readonly ListingBadgeKey[];

const CARD_ICON_SURFACE: Record<(typeof CARD_ICON_KEYS)[number], string> = {
  // Red/danger, not the slate/amber/emerald used for the other (neutral-to-positive) icon
  // badges here — forParts is the one signal on a card that should read as a warning.
  forParts: 'bg-red-600 text-white',
  barterPossible: 'bg-emerald-500 text-white',
  creditAvailable: 'bg-amber-500 text-white',
  vinVerified: 'bg-slate-700 text-white',
};

const CARD_TEXT_SURFACE: Record<(typeof CARD_TEXT_KEYS)[number], string> = {
  isOfficial: 'bg-emerald-700 text-white',
  // indigo, not green — "Rəsmi" (isOfficial) already owns the green family; Salon needs a
  // shade that reads as distinct trust/structure without being mistaken for "official" when
  // both chips sit on the same card.
  hasShowroom: 'bg-indigo-600 text-white',
  // istifadəçi: "sifarişlə sarı rəngdə olsun" — dark text, not white, since yellow is too
  // light for white text to read on.
  availableByOrder: 'bg-yellow-400 text-gray-900',
};

export interface ListingCardFeatureIconsProps {
  car: ListingBadgeValues;
  getLabel: (key: ListingBadgeKey) => string;
  /** Optional — only hasShowroom/availableByOrder have a hint, via listingBadgeHintResolver.
   * Without it, those two still render as plain stickers with no hover panel. Ignored for a
   * key that `getDetail` already answers. */
  getHint?: (key: ListingBadgeKey) => string | undefined;
  /** Optional — lets the caller supply the sticker's full hover-panel content (icons +
   * description) instead of the default clock/building icon + plain-text hint, e.g. a
   * dealer logo + name + address. Takes precedence over `getHint` for the key it answers;
   * returning undefined for a key falls back to `getHint`. */
  getDetail?: (key: ListingBadgeKey) => { icons: ReactNode; description: ReactNode } | undefined;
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
        'opacity-0 transition-opacity duration-150 group-hover/badge:opacity-100 group-focus/badge:opacity-100',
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
  getHint,
  getDetail,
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
        // Salon/Sifarişlə get sticker treatments, not a plain rounded pill — different
        // shapes per istifadəçi: "Salon lent ola bilər, sifarişlə ulduz ola bilər". forParts/
        // isOfficial keep the existing plain pill (not part of this ask).
        const hint = getHint?.(key);
        // panelAlign="right" — this component is only ever placed bottom-right on the
        // card photo (see CarCard.tsx), so a left-anchored panel would grow past the
        // card's own right edge and get clipped by its overflow-hidden (istifadəçi:
        // "panel elan kartının sağ və ya aşağı küncünə düşür və görüntü itir").
        if (key === 'hasShowroom') {
          const detail =
            getDetail?.(key) ?? (hint ? { icons: <BuildingIcon size={14} />, description: hint } : undefined);
          return (
            <RibbonBadge
              key={key}
              label={label}
              className={CARD_TEXT_SURFACE[key]}
              detail={detail}
              panelAlign="right"
              size="sm"
            />
          );
        }
        if (key === 'availableByOrder') {
          const detail =
            getDetail?.(key) ??
            (hint
              ? { icons: <><ClockIcon size={14} /><CarSolidIcon size={14} /></>, description: hint }
              : undefined);
          return (
            <StarburstBadge
              key={key}
              label={label}
              className={CARD_TEXT_SURFACE[key]}
              detail={detail}
              panelAlign="right"
            />
          );
        }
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
            tabIndex={0}
            className={cn(
              // pointer-events-auto — CarCard wraps this whole row in a pointer-events-none
              // overlay div (so the badges don't block clicks on the photo/stretched link
              // beneath them); without re-enabling events on the badge itself, a real
              // pointer can never trigger :hover and the tooltip below never shows (same
              // bug already fixed once for StarburstBadge/RibbonBadge — see those files).
              'group/badge relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full pointer-events-auto',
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

/** Same idea as listingBadgeLabelResolver, for the sticker badges' hover/focus explainer
 * panel — undefined for any key without one (see LISTING_BADGE_HINT_KEYS). */
export function listingBadgeHintResolver<T extends string>(
  translate: (key: T) => string,
): (key: ListingBadgeKey) => string | undefined {
  return (key) => {
    const hintKey = LISTING_BADGE_HINT_KEYS[key];
    return hintKey ? translate(hintKey as T) : undefined;
  };
}
