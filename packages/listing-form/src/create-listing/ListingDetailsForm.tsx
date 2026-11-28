'use client';

import { scrollToSection } from './scrollToListingSection';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  FuelType,
  Transmission,
  VehicleMeta,
  VehicleModelProfile,
} from '@cars/types';
import { Button, cn, Input } from '@cars/ui';
import type { TranslationKey } from '@cars/shared/i18n';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { useCatalogApi } from './listingFormApis';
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
import { EngineSpecCascade } from './EngineSpecCascade';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';
import { useAutoSelectSingleOption } from './useAutoSelectSingleOption';
import { mapCatalogFuelName, mapCatalogTransmissionName } from './catalogMappers';
import { fuelTypeKey, transmissionTypeKey } from '@cars/shared';
import { bodyCategoryIconUrl } from './bodyCategoryIcons';
import { VehicleConditionFields } from './VehicleConditionFields';
import { modificationSeatChoices, seatsAfterModificationPick } from './modificationSeats';

interface Props {
  form: ListingFormState;
  errors: string[];
  /** Bumps on each failed submit so we re-scroll even if the same fields fail. */
  validationAttempt?: number;
  /** See CreateListingView's cascadePaused: true from the moment the user
   * clears a cascade field until they pick again — freezes auto-select and
   * the reveal-scroll below so a clear never reads as "answering a step". */
  cascadePaused?: boolean;
  onChange: (patch: Partial<ListingFormState>) => void;
}

export type SectionId =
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
  | 'location'
  | 'vin';

export function sectionDomId(id: SectionId): string {
  return `listing-section-${id}`;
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
  vin: 'vin',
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

/** Same typography as `@cars/ui` Input error — no Alert box. */
function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-1.5 text-xs text-red-600">
      {message}
    </p>
  );
}

/**
 * Animates a container's height across content changes (e.g. a picker collapsing into a
 * summary chip, or the next cascade step's panel mounting) instead of snapping instantly —
 * that snap is what makes everything below (footer included) visibly jump. CSS can't
 * transition to/from `height: auto`, so this measures the real content height via
 * ResizeObserver and transitions between explicit pixel values.
 *
 * No new dependency: ResizeObserver is a native, purpose-built-for-this browser API (far
 * cheaper than a mutation observer or poll loop) and only fires on actual size changes, not
 * continuously — negligible runtime cost. Deliberately CSS-only rather than framer-motion
 * (already a declared but currently unused dependency in this app): using it here would be
 * its first real import, pulling real bundle weight into the page for something a few lines
 * of native browser API already solves for free.
 */
function SmoothHeight({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    // Deferred to the next frame: ResizeObserver fires before paint, in the same frame as
    // the layout change that triggered it — updating height synchronously here means the
    // browser never paints the *old* height next to the *new* content, so there's nothing
    // for the CSS transition to animate from and the height snaps instead of easing.
    const observer = new ResizeObserver(([entry]) => {
      if (entry) requestAnimationFrame(() => setHeight(entry.contentRect.height));
    });
    observer.observe(el);
    setHeight(el.getBoundingClientRect().height);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none"
      style={{ height }}
    >
      <div ref={contentRef}>{children}</div>
    </div>
  );
}

export function FormGroup({
  title,
  children,
  error,
}: {
  title?: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <div
      data-listing-group
      className={cn(
        'overflow-hidden rounded-xl border bg-white shadow-sm',
        'border-gray-200',
      )}
    >
      {title && <div className="border-b border-gray-100 bg-gray-50 px-4 py-2.5 sm:px-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
      </div>}
      <SmoothHeight>
        <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
          {children}
          {error ? <FieldError message={error} /> : null}
        </div>
      </SmoothHeight>
    </div>
  );
}

export function FormSection({
  id,
  label,
  error,
  children,
  bare = false,
  /** When true, parent renders the message (e.g. control has its own error). */
  hideErrorMessage = false,
}: {
  id: SectionId;
  label: string;
  error?: string;
  children: ReactNode;
  bare?: boolean;
  hideErrorMessage?: boolean;
}) {
  return (
    <section id={sectionDomId(id)} className={cn('scroll-mt-36', !bare && 'space-y-2.5')}>
      {!bare && <h3 className="text-sm font-semibold text-gray-900">{label}</h3>}
      {bare && label ? (
        <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
      ) : null}
      {children}
      {error && !hideErrorMessage ? <FieldError message={error} /> : null}
    </section>
  );
}

/** Content-sized selected chips — never stretched to full row width. */
/** Clicks on a just-appeared selection chip within this window are ignored (see SelectedChip). */
export const CHIP_CLEAR_GUARD_MS = 500;

function SelectedChipRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

export function SelectedChip({
  id,
  fieldLabel,
  value,
  clearLabel,
  onClear,
  media,
  wrapValue = false,
}: {
  id: SectionId;
  fieldLabel: string;
  value: string;
  clearLabel: string;
  onClear: () => void;
  media?: ReactNode;
  /** Allow full value text (e.g. generation years + name) without ellipsis. */
  wrapValue?: boolean;
}) {
  // The chip replaces the option menu in the same spot, and the whole chip clears the field. When
  // a single option is auto-selected (useAutoSelectSingleOption, 480 ms) just as the user clicks
  // that option, the click lands on the fresh chip and silently undoes the selection — the e2e
  // cascade hit exactly this (2026-10-23). A click in its first moments is not a decision to clear.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  const handleClear = () => {
    if (Date.now() - shownAt.current < CHIP_CLEAR_GUARD_MS) return;
    onClear();
  };
  return (
    <section id={sectionDomId(id)} className="scroll-mt-24 w-fit max-w-full">
      <Button
        type="button"
        variant="ghost"
        size="auto"
        onClick={handleClear}
        aria-label={clearLabel}
        title={clearLabel}
        className={cn(
          'w-auto items-center gap-2.5 overflow-hidden rounded-xl border border-primary-300',
          'bg-primary-50 px-2.5 py-2 text-left font-normal shadow-none',
          'hover:border-primary-400 hover:bg-primary-100/80',
          wrapValue ? 'max-w-full sm:max-w-[28rem]' : 'max-w-[24rem]',
        )}
      >
        {media}
        <span className={cn('min-w-0', wrapValue && 'flex-1')}>
          <span className="block text-[10px] font-medium leading-tight text-primary-600/80">
            {fieldLabel}
          </span>
          <span
            className={cn(
              'block text-sm font-semibold leading-snug text-primary-900',
              wrapValue ? 'whitespace-normal break-words' : 'truncate',
            )}
          >
            {value}
          </span>
        </span>
        <span
          aria-hidden
          className="flex h-5 w-5 shrink-0 self-center items-center justify-center rounded-full bg-primary-500 text-xs font-bold leading-none text-white"
        >
          ×
        </span>
      </Button>
    </section>
  );
}

/** Single-page vehicle + specs form — Summary + Active cascade through color. */
export function ListingDetailsForm({ form, errors, validationAttempt = 0, cascadePaused = false, onChange }: Props) {
  const { t } = useListingFormI18n();
  const vehicleCatalogApi = useCatalogApi();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);
  const [baseProfile, setBaseProfile] = useState<VehicleModelProfile | null>(null);
  const [baseProfileLoading, setBaseProfileLoading] = useState(false);
  const [makeLogoUrl, setMakeLogoUrl] = useState<string | null>(null);

  const { profile: cascadeProfile } = useVehicleCascadeProfile(form);

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, [vehicleCatalogApi]);

  useEffect(() => {
    if (!form.makeId) {
      setMakeLogoUrl(null);
      return;
    }
    let cancelled = false;
    vehicleCatalogApi
      .searchMakes(form.make, 40)
      .then((res) => {
        if (cancelled) return;
        const match = res.data.find((m) => m.id === form.makeId);
        setMakeLogoUrl(match?.logoUrl ?? null);
      })
      .catch(() => {
        if (!cancelled) setMakeLogoUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [vehicleCatalogApi, form.makeId, form.make]);

  useEffect(() => {
    if (!form.makeId || !form.modelId) {
      setBaseProfile(null);
      setBaseProfileLoading(false);
      return;
    }
    setBaseProfileLoading(true);
    vehicleCatalogApi
      .modelProfile(form.makeId, form.modelId, { modelName: form.model })
      .then((res) => setBaseProfile(res.data))
      .catch(() => setBaseProfile(null))
      .finally(() => setBaseProfileLoading(false));
  }, [vehicleCatalogApi, form.makeId, form.modelId, form.model]);

  const profile = cascadeProfile ?? baseProfile;
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);

  const yearOptions = useMemo(
    () => (profile?.years?.length ? profile.years : (meta?.years ?? [])),
    [profile?.years, meta?.years],
  );

  // No-generation-data models always get the full global body-type list — never
  // narrowed to a per-model legacy-spec guess (vehicle-model-specs.json's own
  // categories, e.g. Mercedes AMG One's single stored "Coupe"). The external
  // reference marketplace shows every body type for the user to pick when it
  // has no real catalog data for a model; narrowing to one guessed value — even
  // just as the only visible option, auto-select aside — reads as a false
  // "this is known" signal. Same "never silently narrow a guess" rule as the
  // seats/fuel/engine fixes above.
  const bodyCategories = useMemo(() => {
    if (hasCascade && profile?.categories?.length) return profile.categories;
    return meta?.categories ?? [];
  }, [hasCascade, profile?.categories, meta?.categories]);

  useAutoSelectSingleOption({
    form,
    profile,
    yearOptions,
    bodyCategories,
    hasCascade,
    paused: cascadePaused,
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
  // Same as the source's form and the app (listing_vehicle_section.dart): modifications appear
  // only once a gearbox is picked — they used to show next to the gearbox choices. A model
  // with no gearbox options goes straight from drivetrain to modification.
  const transmissionAnswered = Boolean(form.transmissionId) || !(profile?.transmissions?.length);
  const showModification = showTransmission && transmissionAnswered && hasMods;
  const showEngineSpecs = !hasCascade && bodySelected;
  // The no-catalog block folds into chips only once every answer it asks for is in (FLOW §9 #4):
  // folding on fuel + gearbox alone hid an empty engine/horsepower — and the messages naming them.
  // It stays open while the seller is typing in it, so the last keystroke doesn't fold it away.
  const [engineSpecsFocused, setEngineSpecsFocused] = useState(false);
  const engineSpecsAnswered = Boolean(
    form.fuelType && form.transmission && form.engineSize.trim() && form.horsepower.trim(),
  );
  const engineSpecsOpen = showEngineSpecs && (!engineSpecsAnswered || engineSpecsFocused);
  const engineSpecsFolded = showEngineSpecs && !engineSpecsOpen;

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
  /** Price / condition unlock with vehicle core — color is no longer a hard gate. */
  const showListingSpecs = vehicleCoreReady;

  const clearLabel = t('listing.create.clearSelection');
  const selectedGeneration = profile?.generations?.find((g) => g.id === form.generationId);
  const generationImage =
    selectedGeneration?.thumbnailUrl || selectedGeneration?.photoUrl || null;
  const bodyIcon = form.bodyTypeId
    ? bodyCategoryIconUrl(
      form.bodyTypeId,
      bodyCategories.find((c) => c.id === form.bodyTypeId)?.iconUrl,
    )
    : null;
  const selectedColor = meta?.colors?.find((c) => c.name === form.color);
  const selectedMod = mods.find((m) => m.id === form.modificationId);
  // seat counts offered: the chosen modification's own (the source's list for it), else the step's union
  const selectedModSeats = modificationSeatChoices(selectedMod);
  const seatChoices = selectedModSeats.length ? selectedModSeats : profile?.seats ?? [];
  // chips show the catalog's own option text ("Avtomat (AT)"), the same words the option button had
  const catalogFuelName = form.fuelTypeId
    ? (profile?.fuelTypes ?? []).find((o) => o.id === form.fuelTypeId)?.name ?? selectedMod?.fuelTypeName ?? ''
    : '';
  const catalogTransmissionName = form.transmissionId
    ? (profile?.transmissions ?? []).find((o) => o.id === form.transmissionId)?.name ?? selectedMod?.transmissionName ?? ''
    : '';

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
    if (first) scrollToSection(first, 120, { force: true, align: 'center' });
  }, [errors, hasCascade, validationAttempt]);

  useEffect(() => {
    // A clear can move firstIncomplete backward (e.g. clearing fuel type
    // makes it 'fuelType' again) exactly like answering a new step moves it
    // forward — both are just "never seen this transition", so without this
    // guard clearing a field scrolled the page right back down to it, as if
    // the user had just answered a step they'd in fact just asked to undo.
    // Still track the transition while paused, so resuming doesn't fire a
    // stale scroll for a change that already happened during the pause.
    if (cascadePaused) {
      prevIncompleteRef.current = firstIncomplete;
      return;
    }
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
    scrollToSection(firstIncomplete, isCascadeStep ? 220 : 120);
  }, [firstIncomplete, hasExtras, cascadePaused]);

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
      engineSize: 'listing.validation.engineSize',
      horsepower: 'listing.validation.horsepower',
      modification: 'listing.validation.modification',
      color: 'listing.validation.color',
      market: 'listing.validation.market',
      price: 'listing.validation.price',
      mileage: 'listing.validation.mileage',
      location: 'listing.validation.location',
      vin: 'listing.validation.vin',
    };
    const msgKey = map[key];
    return msgKey ? t(msgKey) : undefined;
  }

  return (
    <div className="space-y-5">
      <FormGroup>
        {(form.makeId || form.modelId || form.year) && (
          <SelectedChipRow>
            {form.makeId && form.make ? (
              <SelectedChip
                id="make"
                fieldLabel={t('car.make')}
                value={form.make}
                clearLabel={clearLabel}
                onClear={() => {
                  setMakeLogoUrl(null);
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
                }}
                media={
                  makeLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={makeLogoUrl}
                      alt=""
                      className="h-7 w-7 shrink-0 rounded object-contain"
                    />
                  ) : undefined
                }
              />
            ) : null}
            {form.modelId && form.model ? (
              <SelectedChip
                id="model"
                fieldLabel={t('car.model')}
                value={form.model}
                clearLabel={clearLabel}
                onClear={() => {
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
                }}
              />
            ) : null}
            {form.year ? (
              <SelectedChip
                id="year"
                fieldLabel={t('car.year')}
                value={form.year}
                clearLabel={clearLabel}
                onClear={() => {
                  onChange({
                    year: '',
                    color: '',
                    marketId: '',
                    marketName: '',
                    extras: [],
                    ...resetVehicleCascadeFields(),
                  });
                }}
              />
            ) : null}
          </SelectedChipRow>
        )}

        {!form.makeId && (
          <FormSection id="make" label={t('car.make')} error={err('make')}>
            <MakePicker
              value={form.make}
              makeId={form.makeId}
              onSelect={(make) => {
                setMakeLogoUrl(make.logoUrl);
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
        )}

        {showModel && !form.modelId && (
          <FormSection id="model" label={t('car.model')} error={err('model')}>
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

        {showYear && !form.year && (
          <FormSection id="year" label={t('car.year')} error={err('year')}>
            <ModelYearMenu
              makeId={form.makeId}
              modelId={form.modelId}
              value={form.year}
              fallbackYears={yearOptions}
              loading={baseProfileLoading}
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
          {(bodySelected || form.generationId) && (
            <SelectedChipRow>
              {bodySelected ? (
                <SelectedChip
                  id="body"
                  fieldLabel={t('car.body')}
                  value={form.bodyType}
                  clearLabel={clearLabel}
                  onClear={() => {
                    onChange({
                      bodyType: '',
                      bodyTypeId: '',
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
                  media={
                    bodyIcon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={bodyIcon}
                        alt=""
                        className="h-9 w-auto max-w-[3.25rem] shrink-0 object-contain"
                      />
                    ) : undefined
                  }
                />
              ) : null}
              {form.generationId ? (
                <SelectedChip
                  id="generation"
                  fieldLabel={t('listing.create.generation')}
                  value={form.generationName || form.generationId}
                  clearLabel={clearLabel}
                  wrapValue
                  onClear={() => {
                    onChange({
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
                    });
                  }}
                  media={
                    generationImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={generationImage}
                        alt=""
                        className="h-16 w-[6.5rem] shrink-0 self-center rounded-lg object-cover"
                      />
                    ) : undefined
                  }
                />
              ) : null}
            </SelectedChipRow>
          )}

          {!bodySelected && (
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
          )}

          {showGeneration && !form.generationId && (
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
        || (showColorBlock && seatChoices.length > 0)) && (
        <FormGroup title={t('listing.create.step.specs')}>
          {(form.fuelTypeId || form.drivetrainId || form.transmissionId || form.modificationId
            || engineSpecsFolded) && (
            <SelectedChipRow>
              {form.fuelTypeId || engineSpecsFolded ? (
                <SelectedChip
                  id="fuelType"
                  fieldLabel={t('car.fuel')}
                  value={catalogFuelName || (form.fuelType ? t(fuelTypeKey(form.fuelType as FuelType)) : form.fuelTypeId)}
                  clearLabel={clearLabel}
                  onClear={() => {
                    onChange({
                      fuelTypeId: '',
                      fuelType: '',
                      drivetrainId: '',
                      drivetrain: '',
                      transmissionId: '',
                      modificationId: '',
                      transmission: '',
                      engineSize: '',
                      horsepower: '',
                      color: '',
                    });
                  }}
                />
              ) : null}
              {form.drivetrainId ? (
                <SelectedChip
                  id="drivetrain"
                  fieldLabel={t('listing.create.drivetrain')}
                  value={form.drivetrain || form.drivetrainId}
                  clearLabel={clearLabel}
                  onClear={() => {
                    onChange({
                      drivetrainId: '',
                      drivetrain: '',
                      transmissionId: '',
                      modificationId: '',
                      transmission: '',
                      color: '',
                    });
                  }}
                />
              ) : null}
              {form.transmissionId || engineSpecsFolded ? (
                <SelectedChip
                  id="transmission"
                  fieldLabel={t('car.transmission')}
                  value={catalogTransmissionName
                    || (form.transmission ? t(transmissionTypeKey(form.transmission as Transmission)) : form.transmissionId)}
                  clearLabel={clearLabel}
                  onClear={() => {
                    onChange({
                      transmissionId: '',
                      transmission: '',
                      modificationId: '',
                      engineSize: '',
                      horsepower: '',
                      color: '',
                    });
                  }}
                />
              ) : null}
              {form.modificationId && selectedMod ? (
                <SelectedChip
                  id="modification"
                  fieldLabel={t('listing.create.modification')}
                  value={selectedMod.label}
                  clearLabel={clearLabel}
                  onClear={() => {
                    onChange({
                      modificationId: '',
                      color: '',
                    });
                  }}
                />
              ) : null}
            </SelectedChipRow>
          )}

          {showFuel && !form.fuelTypeId && (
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

          {showDrivetrain && !form.drivetrainId && (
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

          {showTransmission && !form.transmissionId && (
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

          {showModification && !form.modificationId && (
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
                    seats: seatsAfterModificationPick(mod, form.seats),
                    doors: mod.doors != null ? String(mod.doors) : form.doors,
                    color: '',
                  })
                }
              />
            </FormSection>
          )}

          {/* A handful of catalog modifications (mostly rare/exotic makes) don't carry a
              doors value — istifadəçi: "hazır data gəlmirsə manual input göstəririk" — this
              is the one spot that previously broke that rule: neither auto-filled nor
              manually enterable. Only shows when the catalog genuinely left it blank. */}
          {showModification && form.modificationId && !form.doors.trim() && (
            <Input
              label={t('car.doors')}
              type="number"
              placeholder={t('listing.placeholder.doors')}
              min={2}
              max={6}
              value={form.doors}
              onChange={(e) => onChange({ doors: e.target.value })}
            />
          )}

          {engineSpecsOpen && (
            <div
              // only a text field holds it open — a chip click is a finished answer
              onFocus={(e) => setEngineSpecsFocused(e.target instanceof HTMLInputElement)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEngineSpecsFocused(false);
              }}
            >
            <FormSection id="engineSpecs" label={t('listing.create.step.specs')} error={err('fuelType') || err('transmission')}>
              <EngineSpecCascade
                fuelType={form.fuelType}
                engineSize={form.engineSize}
                horsepower={form.horsepower}
                batteryCapacity={form.batteryCapacity}
                transmission={form.transmission}
                onChange={onChange}
                fuelError={err('fuelType')}
                transmissionError={err('transmission')}
                engineError={err('engineSize')}
                horsepowerError={err('horsepower')}
                engineVolumes={meta?.engineVolumes}
              />
            </FormSection>
            </div>
          )}

          {/* Models with no generation/modification catalog data (EngineSpecCascade above
              handles fuel/engine/hp/transmission for them) previously had no way at all to
              record drivetrain, seats or doors — not auto-filled (no catalog data to pull
              from) and not manually enterable either, which is the one real gap in "hazır
              data gəlmirsə manual input göstəririk". Drivetrain/seats fall back to the global
              catalog option lists (meta.gears/meta.seats, the same ones the generation path
              uses once its own model-specific lists run out); doors has no catalog list at
              all, so it's a plain number input, same as EngineSpecCascade's own non-smart
              fallback for engine size/horsepower. */}
          {showEngineSpecs && form.fuelType && form.transmission && (meta?.gears?.length ?? 0) > 0 && (
            <FormSection id="drivetrain" label={t('listing.create.drivetrain')} error={err('drivetrain')}>
              <ChipPicker
                options={meta?.gears ?? []}
                value={form.drivetrainId}
                onChange={(opt) => onChange({ drivetrainId: opt.id, drivetrain: opt.name })}
              />
            </FormSection>
          )}

          {/* No-generation-data models always get the full global seats list — never
              narrowed by profile.seats (vehicle-model-specs.json's one-best-guess), same
              "never silently narrow a guess" rule as body type above. The
              hasCascade-gated profile.seats block further below is mutually exclusive
              with this one (showEngineSpecs only true when !hasCascade), so there's no
              risk of "Yerlərin sayı" rendering twice. */}
          {showEngineSpecs && form.fuelType && form.transmission
            && (meta?.seats?.length ?? 0) > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-gray-900">{t('listing.create.seats')}</h3>
              {/* meta.seats' id is the clean integer ("8" for the "8+" option's own name) —
                  stored value must stay a plain Integer-parseable string for the backend. */}
              <ChipPicker
                options={meta?.seats ?? []}
                value={form.seats}
                onChange={(opt) => onChange({ seats: opt.id })}
              />
            </div>
          )}

          {showEngineSpecs && form.fuelType && form.transmission && (
            <Input
              label={t('car.doors')}
              type="number"
              placeholder={t('listing.placeholder.doors')}
              min={2}
              max={6}
              value={form.doors}
              onChange={(e) => onChange({ doors: e.target.value })}
            />
          )}

          {hasCascade && showColorBlock && seatChoices.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-gray-900">{t('listing.create.seats')}</h3>
              <div className="flex flex-wrap gap-2">
                {seatChoices.map((n) => {
                  const selected = form.seats === String(n);
                  return (
                    <Button
                      key={n}
                      type="button"
                      variant="ghost"
                      onClick={() => onChange({ seats: String(n) })}
                      className={cn(
                        'h-auto rounded-xl border px-4 py-2.5 text-sm font-medium shadow-none',
                        selected
                          ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
                          : 'border-gray-200 bg-white text-gray-800 hover:border-primary-300',
                      )}
                    >
                      {t('listing.create.seatsOption', { count: String(n) })}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
        </FormGroup>
      )}

      {showColorBlock && (
        <FormGroup title={t('listing.create.group.appearance')}>
          {meta && form.color.trim() ? (
            <SelectedChipRow>
              <SelectedChip
                id="color"
                fieldLabel={t('car.color')}
                value={form.color}
                clearLabel={clearLabel}
                onClear={() => onChange({ color: '' })}
                media={
                  selectedColor ? (
                    <span
                      className="h-7 w-7 shrink-0 rounded-full border border-black/10 shadow-sm"
                      style={{ backgroundColor: selectedColor.hex }}
                    />
                  ) : undefined
                }
              />
            </SelectedChipRow>
          ) : meta ? (
            <FormSection id="color" label={t('car.color')} error={err('color')}>
              <ColorMenu
                colors={meta.colors}
                value={form.color}
                onChange={(color) => onChange({ color })}
                embedded
              />
            </FormSection>
          ) : null}
        </FormGroup>
      )}

      {showColorBlock && hasMarkets && Boolean(form.color.trim()) && (
        <FormGroup title={t('listing.create.market')} error={err('market')}>
          <FormSection id="market" label="" bare>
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
        <FormGroup title={t('car.condition.section')}>
          <div id="listing-section-vin">
            <VehicleConditionFields form={form} errors={errors} onChange={onChange} />
          </div>
        </FormGroup>
      )}

    </div>
  );
}
