'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  FuelType,
  Transmission,
  VehicleMeta,
  VehicleModelProfile,
  VehicleOption,
} from '@cars/types';
import { cn, Input } from '@/design-system';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { formatGroupedDigits, parseGroupedDigits } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useSalonActive } from '@/modules/dashboard/hooks/useSalonActive';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';
import type { ListingFormState } from './listingFormSchema';
import { resetVehicleCascadeFields } from './listingFormSchema';
import { MakePicker } from './MakePicker';
import { ModelPickerPanel } from './ModelPickerPanel';
import { BodyTypeMenu } from './BodyTypeMenu';
import { ColorMenu } from './ColorMenu';
import { ModelYearMenu } from './ModelYearMenu';
import { GenerationPicker } from './GenerationPicker';
import { ChipPicker } from './ChipPicker';
import { ExtrasPicker } from './ExtrasPicker';
import { ModificationPicker } from './ModificationPicker';
import { CityGridPicker } from './CityGridPicker';
import { EngineSpecCascade } from './EngineSpecCascade';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';
import { useAutoSelectSingleOption } from './useAutoSelectSingleOption';
import { mapCatalogFuelName, mapCatalogTransmissionName } from './catalogMappers';

interface Props {
  form: ListingFormState;
  errors: string[];
  /** Bumps on each failed submit so we re-scroll even if the same fields fail. */
  validationAttempt?: number;
  onChange: (patch: Partial<ListingFormState>) => void;
}

type SectionId =
  | 'make'
  | 'model'
  | 'year'
  | 'body'
  | 'generation'
  | 'fuelType'
  | 'drivetrain'
  | 'transmission'
  | 'modification'
  | 'engineSpecs'
  | 'color'
  | 'market'
  | 'extras'
  | 'price'
  | 'mileage'
  | 'location';

function sectionDomId(id: SectionId): string {
  return `listing-section-${id}`;
}

let scrollTimer: number | undefined;

/**
 * Smooth scroll so the section sits near the top of the viewport.
 * Prefer this over scrollIntoView({ block: 'center' }) for progressive unlock —
 * centering often jumps upward when the next section is already nearby.
 */
function scrollToSection(
  id: SectionId,
  delayMs = 140,
  block: ScrollLogicalPosition = 'start',
) {
  if (scrollTimer !== undefined) window.clearTimeout(scrollTimer);
  window.requestAnimationFrame(() => {
    scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(sectionDomId(id));
      if (!el) return;
      if (block === 'center') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const offset = 96;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }, delayMs);
  });
}

const ERROR_TO_SECTION: Record<string, SectionId> = {
  make: 'make',
  model: 'model',
  year: 'year',
  body: 'body',
  generation: 'generation',
  fuelType: 'fuelType',
  drivetrain: 'drivetrain',
  transmission: 'transmission',
  modification: 'modification',
  color: 'color',
  market: 'market',
  price: 'price',
  mileage: 'mileage',
  location: 'location',
};

function resolveFirstIncompleteSection(
  form: ListingFormState,
  hasCascade: boolean,
  hasMods: boolean,
  hasMarkets: boolean,
): SectionId | null {
  if (!form.makeId) return 'make';
  if (!form.modelId) return 'model';
  if (!form.year) return 'year';
  if (!form.bodyTypeId && !form.bodyType) return 'body';
  if (hasCascade) {
    if (!form.generationId) return 'generation';
    if (!form.fuelTypeId) return 'fuelType';
    if (!form.drivetrainId) return 'drivetrain';
    if (!form.transmissionId) return 'transmission';
    if (hasMods && !form.modificationId) return 'modification';
  } else if (!form.fuelType || !form.transmission) {
    return 'engineSpecs';
  }
  if (!form.color.trim()) return 'color';
  if (hasMarkets && !form.marketId) return 'market';
  if (!form.price || Number(form.price) <= 0) return 'price';
  if (form.mileage === '' || Number(form.mileage) < 0) return 'mileage';
  if (!form.location.trim()) return 'location';
  return null;
}

/** Scroll through catalog + bazar; stop before price/mileage/location. */
const SCROLLABLE_INCOMPLETE = new Set<SectionId>([
  'model',
  'year',
  'body',
  'generation',
  'fuelType',
  'drivetrain',
  'transmission',
  'modification',
  'engineSpecs',
  'color',
  'market',
  'extras',
]);

function FormGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 bg-gray-50 px-4 py-2.5 sm:px-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
      </div>
      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">{children}</div>
    </div>
  );
}

function FormSection({
  id,
  label,
  error,
  children,
  selectedLabel,
  onClearSelected,
  clearLabel,
  bare = false,
}: {
  id: SectionId;
  label: string;
  error?: string;
  children: ReactNode;
  /** When set, picker collapses to a compact selected chip. */
  selectedLabel?: string;
  onClearSelected?: () => void;
  clearLabel?: string;
  /** Skip field chrome — for fields grouped in a shared row. */
  bare?: boolean;
}) {
  const collapsed = Boolean(selectedLabel && onClearSelected);

  // Selected sections collapse to a single "label — chip" row so the finished
  // steps stay compact and the open step stands out.
  return (
    <section id={sectionDomId(id)} className={cn('scroll-mt-24', !bare && 'space-y-0')}>
      {collapsed ? (
        <div className="flex items-center gap-3">
          <h3 className="w-20 shrink-0 text-sm font-medium text-gray-500 sm:w-24">{label}</h3>
          <button
            type="button"
            onClick={onClearSelected}
            aria-label={clearLabel}
            title={clearLabel}
            className={cn(
              'inline-flex max-w-full items-center gap-2 rounded-lg border border-primary-300 bg-primary-50',
              'px-3 py-1.5 text-left text-sm font-semibold text-primary-800',
              'transition-colors hover:border-primary-400 hover:bg-primary-100',
            )}
          >
            <span className="min-w-0 truncate">{selectedLabel}</span>
            <span
              aria-hidden
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold leading-none text-white"
            >
              ×
            </span>
          </button>
        </div>
      ) : (
        <div className={cn(bare ? undefined : 'space-y-2.5')}>
          {!bare && <h3 className="text-sm font-semibold text-gray-900">{label}</h3>}
          {bare && label ? (
            <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
          ) : null}
          {children}
        </div>
      )}
      {error ? <p className="mt-2 text-sm font-medium text-red-600">{error}</p> : null}
    </section>
  );
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

/** Single-page vehicle + specs form (no stacked field steps). */
export function ListingDetailsForm({ form, errors, validationAttempt = 0, onChange }: Props) {
  const { t } = useI18n();
  const salonActive = useSalonActive();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);
  const [baseProfile, setBaseProfile] = useState<VehicleModelProfile | null>(null);
  const [fetchedBodyCategories, setFetchedBodyCategories] = useState<VehicleOption[]>([]);

  const { profile: cascadeProfile } = useVehicleCascadeProfile(form);

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    if (!form.makeId || !form.modelId) {
      setBaseProfile(null);
      return;
    }
    vehicleCatalogApi
      .modelProfile(form.makeId, form.modelId, { modelName: form.model })
      .then((res) => setBaseProfile(res.data))
      .catch(() => setBaseProfile(null));
  }, [form.makeId, form.modelId, form.model]);

  const profile = cascadeProfile ?? baseProfile;
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);

  const yearOptions = useMemo(
    () => (profile?.years?.length ? profile.years : (meta?.years ?? [])),
    [profile?.years, meta?.years],
  );

  const bodyCategories = useMemo(() => {
    if (hasCascade && profile?.categories?.length) return profile.categories;
    return fetchedBodyCategories;
  }, [hasCascade, profile?.categories, fetchedBodyCategories]);

  useEffect(() => {
    if (!form.makeId || !form.modelId) {
      setFetchedBodyCategories([]);
      return;
    }
    if (hasCascade && profile?.categories?.length) {
      setFetchedBodyCategories([]);
      return;
    }
    let cancelled = false;
    vehicleCatalogApi
      .categoriesForModel(form.makeId, form.modelId, form.model)
      .then((res) => {
        if (!cancelled) setFetchedBodyCategories(res.data);
      })
      .catch(() => {
        if (!cancelled) setFetchedBodyCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [form.makeId, form.modelId, form.model, hasCascade, profile?.categories?.length]);

  useEffect(() => {
    if (!salonActive && form.availableByOrder) {
      onChange({ availableByOrder: false });
    }
  }, [salonActive, form.availableByOrder, onChange]);

  useAutoSelectSingleOption({
    form,
    profile,
    yearOptions,
    bodyCategories,
    hasCascade,
    onChange,
  });

  const bodySelected = Boolean(form.bodyTypeId || form.bodyType);
  const mods = profile?.modifications ?? [];
  const hasMods = mods.length > 0;

  const showModel = Boolean(form.makeId);
  const showYear = Boolean(form.modelId);
  const showBody = Boolean(form.year);
  const showGeneration = hasCascade && bodySelected;
  const showFuel = hasCascade && Boolean(form.generationId);
  const showDrivetrain = showFuel && Boolean(form.fuelTypeId);
  const showTransmission = showDrivetrain && Boolean(form.drivetrainId);
  const showModification = showTransmission && hasMods;
  const showEngineSpecs = !hasCascade && bodySelected;

  const vehicleCoreReady = hasCascade
    ? Boolean(
      form.generationId
      && form.fuelTypeId
      && form.drivetrainId
      && form.transmissionId
      && (!hasMods || form.modificationId),
    )
    : Boolean(bodySelected && form.fuelType && form.transmission);

  const showColorBlock = vehicleCoreReady;
  const hasMarkets = (meta?.markets?.length ?? 0) > 0;
  const hasExtras = (meta?.extras?.length ?? 0) > 0;
  /** Price, city, description, badges — unlock right after color. */
  const showListingSpecs = Boolean(form.color.trim());

  const prevErrorsKeyRef = useRef('');
  const prevIncompleteRef = useRef<SectionId | null>(null);
  const prevMarketIdRef = useRef(form.marketId);
  const prevColorForExtrasRef = useRef(form.color.trim());

  const firstIncomplete = useMemo(
    () => resolveFirstIncompleteSection(form, hasCascade, hasMods, hasMarkets),
    [form, hasCascade, hasMods, hasMarkets],
  );

  useEffect(() => {
    if (errors.length === 0) {
      prevErrorsKeyRef.current = '';
      return;
    }
    const key = `${validationAttempt}:${errors.join(',')}`;
    if (prevErrorsKeyRef.current === key) return;
    prevErrorsKeyRef.current = key;
    const first = errors
      .map((e) => {
        if ((e === 'fuelType' || e === 'transmission') && !hasCascade) return 'engineSpecs' as SectionId;
        return ERROR_TO_SECTION[e];
      })
      .find(Boolean);
    if (first) scrollToSection(first, 120, 'center');
  }, [errors, hasCascade, validationAttempt]);

  // Smooth-scroll only to the first incomplete scrollable section (incl. Bazar after color).
  // Use block:'start' (via scrollTo) for unlock steps — 'center' jumps upward when the next
  // section is already nearby (e.g. Bazar → Avadanlıq).
  useEffect(() => {
    if (!firstIncomplete) {
      const prev = prevIncompleteRef.current;
      prevIncompleteRef.current = null;
      if (prev === 'market') {
        scrollToSection(hasExtras ? 'extras' : 'price', 280);
      }
      return;
    }
    if (prevIncompleteRef.current === null) {
      prevIncompleteRef.current = firstIncomplete;
      return;
    }
    if (prevIncompleteRef.current === firstIncomplete) return;

    const prev = prevIncompleteRef.current;
    prevIncompleteRef.current = firstIncomplete;

    // After Bazar is chosen, scroll down to Avadanlıq (or price if no extras).
    if (prev === 'market') {
      scrollToSection(hasExtras ? 'extras' : 'price', 280);
      return;
    }

    if (!SCROLLABLE_INCOMPLETE.has(firstIncomplete)) return;
    const isCascadeStep =
      firstIncomplete === 'generation'
      || firstIncomplete === 'fuelType'
      || firstIncomplete === 'drivetrain'
      || firstIncomplete === 'transmission'
      || firstIncomplete === 'modification';
    scrollToSection(firstIncomplete, isCascadeStep ? 420 : 160, isCascadeStep ? 'center' : 'start');
  }, [firstIncomplete, hasExtras]);

  // Color selected + no markets → Avadanlıq; market selected → Avadanlıq (backup if firstIncomplete
  // does not transition through 'market', e.g. already-complete form).
  useEffect(() => {
    const marketJustSelected = !prevMarketIdRef.current && Boolean(form.marketId);
    prevMarketIdRef.current = form.marketId;

    const colorJustSelected = !prevColorForExtrasRef.current && Boolean(form.color.trim());
    prevColorForExtrasRef.current = form.color.trim();

    if (marketJustSelected) {
      scrollToSection(hasExtras ? 'extras' : 'price', 320);
      return;
    }

    if (colorJustSelected && !hasMarkets && hasExtras) {
      scrollToSection('extras', 280);
    }
  }, [form.marketId, form.color, hasMarkets, hasExtras]);

  function err(key: string): string | undefined {
    if (!errors.includes(key)) return undefined;
    const map: Record<string, TranslationKey> = {
      make: 'listing.validation.make',
      model: 'listing.validation.model',
      year: 'listing.validation.year',
      body: 'listing.validation.body',
      generation: 'listing.validation.generation',
      fuelType: 'listing.validation.fuelType',
      drivetrain: 'listing.validation.drivetrain',
      transmission: 'listing.validation.transmission',
      modification: 'listing.validation.modification',
      color: 'listing.validation.color',
      market: 'listing.validation.market',
      price: 'listing.validation.price',
      mileage: 'listing.validation.mileage',
      location: 'listing.validation.location',
    };
    const msgKey = map[key];
    return msgKey ? t(msgKey) : undefined;
  }

  return (
    <div className="space-y-5">
      <FormGroup title={t('listing.create.step.vehicle')}>
      <FormSection
        id="make"
        label={t('car.make')}
        error={err('make')}
        selectedLabel={form.makeId && form.make ? form.make : undefined}
        clearLabel={t('listing.create.clearSelection')}
        onClearSelected={
          form.makeId
            ? () => {
                onChange({
                  make: '',
                  makeId: '',
                  model: '',
                  modelId: '',
                  year: '',
                  color: '',
                  marketId: '',
                  marketName: '',
                  extras: [],
                  ...resetVehicleCascadeFields(),
                });
              }
            : undefined
        }
      >
        <MakePicker
          value={form.make}
          makeId={form.makeId}
          onSelect={(make) => {
            onChange({
              make: make.name,
              makeId: make.id,
              model: '',
              modelId: '',
              year: '',
              color: '',
              marketId: '',
              marketName: '',
              extras: [],
              ...resetVehicleCascadeFields(),
            });
          }}
          embedded
        />
      </FormSection>

      {showModel && (
        <FormSection
          id="model"
          label={t('car.model')}
          error={err('model')}
          selectedLabel={form.modelId && form.model ? form.model : undefined}
          clearLabel={t('listing.create.clearSelection')}
          onClearSelected={
            form.modelId
              ? () => {
                  onChange({
                    model: '',
                    modelId: '',
                    year: '',
                    color: '',
                    marketId: '',
                    marketName: '',
                    extras: [],
                    ...resetVehicleCascadeFields(),
                  });
                }
              : undefined
          }
        >
          <ModelPickerPanel
            makeId={form.makeId}
            makeName={form.make}
            value={form.model}
            modelId={form.modelId}
            onSelect={(model) => {
              onChange({
                model: model.name,
                modelId: model.id,
                year: '',
                ...resetVehicleCascadeFields(),
                color: '',
                marketId: '',
                marketName: '',
                extras: [],
              });
            }}
            embedded
          />
        </FormSection>
      )}

      {showYear && (
        <FormSection
          id="year"
          label={t('car.year')}
          error={err('year')}
          selectedLabel={form.year || undefined}
          clearLabel={t('listing.create.clearSelection')}
          onClearSelected={
            form.year
              ? () => {
                  onChange({
                    year: '',
                    color: '',
                    marketId: '',
                    marketName: '',
                    extras: [],
                    ...resetVehicleCascadeFields(),
                  });
                }
              : undefined
          }
        >
          <ModelYearMenu
            makeId={form.makeId}
            modelId={form.modelId}
            modelName={form.model}
            value={form.year}
            fallbackYears={yearOptions}
            onChange={(patch) => {
              onChange({ ...patch, ...resetVehicleCascadeFields() });
            }}
            embedded
          />
        </FormSection>
      )}
      </FormGroup>

      {showBody && (
        <FormGroup title={t('listing.create.group.body')}>
        <FormSection id="body" label={t('car.body')} error={err('body')}>
          <BodyTypeMenu
            makeId={form.makeId}
            modelId={form.modelId}
            modelName={form.model}
            value={form.bodyType}
            valueId={form.bodyTypeId}
            categories={bodyCategories.length > 0 ? bodyCategories : undefined}
            onChange={(bodyType, categoryId) => {
              onChange({
                bodyType,
                bodyTypeId: categoryId || '',
                generationId: '',
                generationName: '',
                fuelTypeId: '',
                drivetrainId: '',
                drivetrain: '',
                transmissionId: '',
                modificationId: '',
                fuelType: '',
                transmission: '',
                engineSize: '',
                horsepower: '',
                color: '',
                marketId: '',
                marketName: '',
                extras: [],
              });
            }}
          />
        </FormSection>

        {showGeneration && (
          <FormSection id="generation" label={t('listing.create.generation')} error={err('generation')}>
            <GenerationPicker
              generations={profile?.generations ?? []}
              value={form.generationId}
              onChange={(gen) => {
                const label = [gen.yearsLabel, gen.name].filter(Boolean).join(', ');
                onChange({
                  generationId: gen.id,
                  generationName: label,
                  fuelTypeId: '',
                  drivetrainId: '',
                  drivetrain: '',
                  transmissionId: '',
                  modificationId: '',
                  fuelType: '',
                  transmission: '',
                  engineSize: '',
                  horsepower: '',
                  color: '',
                });
              }}
            />
          </FormSection>
        )}
      </FormGroup>
      )}

      {(showFuel || showDrivetrain || showTransmission || showModification || showEngineSpecs
        || (showColorBlock && (profile?.seats?.length ?? 0) > 0)) && (
        <FormGroup title={t('listing.create.step.specs')}>
      {showFuel && (
        <FormSection id="fuelType" label={t('car.fuel')} error={err('fuelType')}>
          <ChipPicker
            options={profile?.fuelTypes ?? meta?.fuelTypes ?? []}
            value={form.fuelTypeId}
            onChange={(opt) =>
              onChange({
                fuelTypeId: opt.id,
                fuelType: mapCatalogFuelName(opt.name),
                drivetrainId: '',
                drivetrain: '',
                transmissionId: '',
                modificationId: '',
                transmission: '',
                engineSize: '',
                horsepower: '',
                color: '',
              })
            }
          />
        </FormSection>
      )}

      {showDrivetrain && (
        <FormSection id="drivetrain" label={t('listing.create.drivetrain')} error={err('drivetrain')}>
          <ChipPicker
            options={profile?.gears ?? meta?.gears ?? []}
            value={form.drivetrainId}
            onChange={(opt) =>
              onChange({
                drivetrainId: opt.id,
                drivetrain: opt.name,
                transmissionId: '',
                modificationId: '',
                transmission: '',
                color: '',
              })
            }
          />
        </FormSection>
      )}

      {showTransmission && (
        <FormSection id="transmission" label={t('car.transmission')} error={err('transmission')}>
          <ChipPicker
            options={profile?.transmissions ?? meta?.transmissions ?? []}
            value={form.transmissionId}
            onChange={(opt) =>
              onChange({
                transmissionId: opt.id,
                transmission: mapCatalogTransmissionName(opt.name),
                modificationId: '',
                engineSize: '',
                horsepower: '',
                color: '',
              })
            }
          />
        </FormSection>
      )}

      {showModification && (
        <FormSection id="modification" label={t('listing.create.modification')} error={err('modification')}>
          <ModificationPicker
            modifications={mods}
            value={form.modificationId}
            onChange={(mod) =>
              onChange({
                modificationId: mod.id,
                fuelTypeId: mod.fuelTypeId || form.fuelTypeId,
                fuelType: (mod.fuelType as FuelType) || form.fuelType,
                drivetrainId: mod.gearId || form.drivetrainId,
                drivetrain: mod.gearName || form.drivetrain,
                transmissionId: mod.transmissionId || form.transmissionId,
                transmission: (mod.transmission as Transmission) || form.transmission,
                engineSize: mod.engineCapacityLiters != null ? String(mod.engineCapacityLiters) : form.engineSize,
                horsepower: mod.powerHp != null ? String(mod.powerHp) : form.horsepower,
                seats: mod.seats != null ? String(mod.seats) : form.seats,
                doors: mod.doors != null ? String(mod.doors) : form.doors,
                color: '',
              })
            }
          />
        </FormSection>
      )}

      {showEngineSpecs && (
        <FormSection id="engineSpecs" label={t('listing.create.step.specs')} error={err('fuelType') || err('transmission')}>
          <EngineSpecCascade
            makeId={form.makeId}
            modelId={form.modelId}
            modelName={form.model}
            year={form.year}
            generationId={form.generationId}
            bodyTypeId={form.bodyTypeId}
            bodyType={form.bodyType}
            fuelType={form.fuelType}
            engineSize={form.engineSize}
            horsepower={form.horsepower}
            transmission={form.transmission}
            onChange={onChange}
            fuelError={err('fuelType')}
            transmissionError={err('transmission')}
          />
        </FormSection>
      )}

          {showColorBlock && (profile?.seats?.length ?? 0) > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-gray-900">{t('listing.create.seats')}</h3>
              <div className="flex flex-wrap gap-2">
                {(profile?.seats ?? []).map((n) => {
                  const selected = form.seats === String(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onChange({ seats: String(n) })}
                      className={cn(
                        'rounded-full border px-4 py-2.5 text-sm font-medium transition-colors',
                        selected
                          ? 'border-primary-500 bg-primary-500 text-white shadow-sm'
                          : 'border-gray-200 bg-white text-gray-800 hover:border-primary-300',
                      )}
                    >
                      {t('listing.create.seatsOption', { count: String(n) })}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </FormGroup>
      )}

      {showColorBlock && (
        <FormGroup title={t('listing.create.group.appearance')}>
          {meta && (
            <FormSection id="color" label={t('car.color')} error={err('color')}>
              <ColorMenu
                colors={meta.colors}
                value={form.color}
                onChange={(color) => onChange({ color })}
                embedded
              />
            </FormSection>
          )}
        </FormGroup>
      )}

      {showColorBlock && hasMarkets && Boolean(form.color.trim()) && (
        <FormGroup title={t('listing.create.market')}>
          <FormSection id="market" label="" bare error={err('market')}>
            <ChipPicker
              options={meta?.markets ?? []}
              value={form.marketId}
              onChange={(opt) => onChange({ marketId: opt.id, marketName: opt.name })}
            />
          </FormSection>
        </FormGroup>
      )}

      {showListingSpecs && hasExtras && (
        <FormGroup title={t('listing.create.extras')}>
          <FormSection id="extras" label="" bare>
            <ExtrasPicker
              options={meta?.extras ?? []}
              value={form.extras}
              onChange={(extras) => onChange({ extras })}
            />
          </FormSection>
        </FormGroup>
      )}

      {showListingSpecs && (
        <FormGroup title={t('listing.create.group.listing')}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormSection id="price" label={`${t('car.price')} (AZN)`} error={err('price')} bare>
              <Input
                type="text"
                inputMode="numeric"
                placeholder={formatGroupedDigits('25000')}
                value={formatGroupedDigits(form.price)}
                onChange={(e) => onChange({ price: parseGroupedDigits(e.target.value) })}
              />
            </FormSection>

            <FormSection id="mileage" label={`${t('car.mileage')} (km)`} error={err('mileage')} bare>
              <Input
                type="text"
                inputMode="numeric"
                placeholder={formatGroupedDigits('80000')}
                value={formatGroupedDigits(form.mileage)}
                onChange={(e) => onChange({ mileage: parseGroupedDigits(e.target.value) })}
              />
            </FormSection>
          </div>

          <FormSection id="location" label={t('car.location')} error={err('location')}>
            <CityGridPicker
              value={form.location}
              onChange={(location) => onChange({ location })}
              error={err('location')}
            />
          </FormSection>

          <ListingBadgePicker
            title={t('car.listingBadges')}
            value={{
              isOfficial: form.isOfficial,
              hasShowroom: form.hasShowroom,
              vinVerified: form.vinVerified,
              availableByOrder: form.availableByOrder,
              barterPossible: form.barterPossible,
              creditAvailable: form.creditAvailable,
              creditRate: form.creditRate ? Number(form.creditRate) : null,
            }}
            onChange={(patch) => {
              const { creditRate, ...rest } = patch;
              onChange({
                ...rest,
                ...(creditRate !== undefined
                  ? { creditRate: creditRate != null ? String(creditRate) : '' }
                  : {}),
              });
            }}
            getLabel={(key) => badgeLabel(key, t)}
            creditRateLabel={t('car.creditRate.label')}
            hiddenKeys={salonActive ? [] : ['availableByOrder']}
          />
        </FormGroup>
      )}
    </div>
  );
}
