'use client';

import { useEffect, useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import type { VehicleMeta } from '@cars/types';
import { Input, Textarea, CitySelect } from '@/design-system';
import { IconSelect } from '@cars/ui/icon-select';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import type { ListingFormState } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { getConditionOptions } from './listingFormIcons';
import { MakePicker } from './MakePicker';
import { ModelPickerPanel } from './ModelPickerPanel';
import { BodyTypeMenu } from './BodyTypeMenu';
import { ColorMenu } from './ColorMenu';
import { ModelYearMenu } from './ModelYearMenu';
import { ProgressiveSelectionStep } from './ProgressiveSelectionStep';
import { EngineSpecCascade } from './EngineSpecCascade';
import { Step3Media } from './Step3Media';
import {
  firstIncompleteListingField,
  isListingFieldComplete,
  listingFieldDisplayValue,
  LISTING_FIELD_ORDER,
  type ListingFieldId,
} from './listingSelectionFlow';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  pendingImages: File[];
  pendingVideo: File | null;
  onPendingImagesChange: (files: File[]) => void;
  onPendingVideoChange: (file: File | null) => void;
  showGuestHint?: boolean;
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

export function CreateListingFlow({
  form,
  errors,
  onChange,
  pendingImages,
  pendingVideo,
  onPendingImagesChange,
  onPendingVideoChange,
  showGuestHint,
}: Props) {
  const { t } = useI18n();
  const loadCities = useLoadCities();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);
  const [activeField, setActiveField] = useState<ListingFieldId | 'complete'>('make');
  const [editingField, setEditingField] = useState<ListingFieldId | null>(null);
  const [skippedFields, setSkippedFields] = useState<Set<ListingFieldId>>(new Set());

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    if (editingField) return;
    setActiveField(firstIncompleteListingField(form, skippedFields));
  }, [form, editingField, skippedFields]);

  const suggestions = useMemo(
    () => getListingSuggestions({ make: form.make, model: form.model, year: form.year, condition: form.condition }),
    [form.make, form.model, form.year, form.condition],
  );

  const conditionOptions = getConditionOptions();
  const conditionLabel = conditionOptions.find((o) => o.value === form.condition)?.label;
  const yearOptions = meta?.years ?? [];

  const displayLabels = useMemo(
    () => ({
      condition: conditionLabel,
      fuel: form.fuelType ? FUEL_TYPE_LABELS[form.fuelType] : undefined,
      transmission: form.transmission ? TRANSMISSION_LABELS[form.transmission] : undefined,
      photoCount: t('listing.review.photoCount', { count: String(form.imageUrls.length) }),
      hasVideo: t('listing.media.video'),
    }),
    [conditionLabel, form.fuelType, form.transmission, form.imageUrls.length, t],
  );

  function beginEdit(field: ListingFieldId) {
    setEditingField(field);
    setActiveField(field);
    if (field === 'bodyType' || field === 'description') {
      setSkippedFields((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
    }
  }

  function finishSelection() {
    setEditingField(null);
  }

  function handleMakeSelect(make: { id: string; name: string }) {
    onChange({
      make: make.name,
      makeId: make.id,
      model: '',
      modelId: '',
      bodyType: '',
      year: '',
      fuelType: '',
      engineSize: '',
      horsepower: '',
      transmission: '',
    });
    setSkippedFields(new Set());
    finishSelection();
  }

  function handleModelSelect(model: { id: string; name: string }) {
    onChange({
      model: model.name,
      modelId: model.id,
      bodyType: '',
      year: '',
      fuelType: '',
      engineSize: '',
      horsepower: '',
      transmission: '',
    });
    finishSelection();
  }

  function handlePriceChange(price: string) {
    onChange({ price });
    if (Number(price) > 0) finishSelection();
  }

  function handleMileageChange(mileage: string) {
    onChange({ mileage });
    if (mileage !== '' && Number(mileage) >= 0) finishSelection();
  }

  function handleEngineChange(patch: Partial<ListingFormState>) {
    onChange(patch);
    const next = { ...form, ...patch };
    if (next.fuelType && next.transmission) finishSelection();
  }

  function handleLocationChange(location: string) {
    onChange({ location });
    if (location.trim()) finishSelection();
  }

  function skipField(field: ListingFieldId) {
    setSkippedFields((prev) => new Set(prev).add(field));
    finishSelection();
  }

  function fieldError(field: ListingFieldId): string | undefined {
    const map: Partial<Record<ListingFieldId, string>> = {
      make: errors.includes('make') ? t('auth.error.required.first') : undefined,
      model: errors.includes('model') ? t('auth.error.required.last') : undefined,
      year: errors.includes('year') ? t('car.year') : undefined,
      condition: errors.includes('condition') ? t('car.condition') : undefined,
      color: errors.includes('color') ? t('car.color') : undefined,
      price: errors.includes('price') ? t('car.price') : undefined,
      mileage: errors.includes('mileage') ? t('car.mileage') : undefined,
      engineSpecs: errors.includes('fuelType') ? t('car.fuel') : errors.includes('transmission') ? t('car.transmission') : undefined,
      location: errors.includes('location') ? t('car.location') : undefined,
      media: errors.includes('photos') ? t('listing.media.minPhotosWarning') : undefined,
    };
    return map[field];
  }

  const fieldLabels: Record<ListingFieldId, string> = {
    make: t('car.make'),
    model: t('car.model'),
    year: t('car.year'),
    condition: t('car.condition'),
    bodyType: t('car.body'),
    generation: t('listing.create.generation'),
    fuelType: t('car.fuel'),
    drivetrain: t('listing.create.drivetrain'),
    transmission: t('car.transmission'),
    modification: t('listing.create.modification'),
    seats: t('listing.create.seats'),
    color: t('car.color'),
    market: t('listing.create.market'),
    price: `${t('car.price')} (AZN)`,
    mileage: `${t('car.mileage')} (km)`,
    engineSpecs: t('listing.create.step.specs'),
    location: t('car.location'),
    description: t('car.description'),
    media: t('listing.create.step.media'),
  };

  return (
    <LayoutGroup>
      <div className="space-y-3">
        {LISTING_FIELD_ORDER.map((fieldId, index) => {
          const completed = isListingFieldComplete(fieldId, form)
            || (fieldId === 'bodyType' && skippedFields.has('bodyType'))
            || (fieldId === 'description' && skippedFields.has('description'));
          const active = activeField === fieldId;
          const displayValue = listingFieldDisplayValue(fieldId, form, displayLabels);

          return (
            <ProgressiveSelectionStep
              key={fieldId}
              index={index}
              label={fieldLabels[fieldId]}
              value={displayValue}
              completed={completed}
              active={active}
              onEdit={() => beginEdit(fieldId)}
              error={fieldError(fieldId)}
            >
              {fieldId === 'make' && (
                <MakePicker value={form.make} makeId={form.makeId} onSelect={handleMakeSelect} embedded />
              )}

              {fieldId === 'model' && form.makeId && (
                <ModelPickerPanel
                  makeId={form.makeId}
                  makeName={form.make}
                  value={form.model}
                  modelId={form.modelId}
                  onSelect={handleModelSelect}
                  embedded
                />
              )}

              {fieldId === 'year' && (
                <ModelYearMenu
                  makeId={form.makeId}
                  modelId={form.modelId}
                  modelName={form.model}
                  value={form.year}
                  condition={form.condition}
                  fallbackYears={yearOptions}
                  onChange={(patch) => { onChange(patch); finishSelection(); }}
                  autoOpen
                  embedded
                />
              )}

              {fieldId === 'condition' && (
                <IconSelect
                  options={conditionOptions}
                  value={form.condition}
                  onChange={(condition) => {
                    onChange({ condition: condition as ListingFormState['condition'] });
                    finishSelection();
                  }}
                  placeholder={t('action.filter')}
                />
              )}

              {fieldId === 'bodyType' && (
                <div className="space-y-2">
                  <BodyTypeMenu
                    makeId={form.makeId}
                    modelId={form.modelId}
                    modelName={form.model}
                    value={form.bodyType}
                    onChange={(bodyType) => { onChange({ bodyType }); finishSelection(); }}
                    autoOpen
                    embedded
                  />
                  <button
                    type="button"
                    onClick={() => skipField('bodyType')}
                    className="text-xs font-medium text-gray-500 underline-offset-2 hover:text-primary-600 hover:underline"
                  >
                    {t('listing.body.skip')}
                  </button>
                </div>
              )}

              {fieldId === 'color' && meta && (
                <ColorMenu
                  colors={meta.colors}
                  value={form.color}
                  onChange={(color) => { onChange({ color }); finishSelection(); }}
                  autoOpen
                  embedded
                />
              )}

              {fieldId === 'price' && (
                <Input
                  type="number"
                  placeholder="25000"
                  min={0}
                  value={form.price}
                  onChange={(e) => handlePriceChange(e.target.value)}
                />
              )}

              {fieldId === 'mileage' && (
                <Input
                  type="number"
                  placeholder="80000"
                  min={0}
                  value={form.mileage}
                  onChange={(e) => handleMileageChange(e.target.value)}
                />
              )}

              {fieldId === 'engineSpecs' && (
                <EngineSpecCascade
                  makeId={form.makeId}
                  modelId={form.modelId}
                  fuelType={form.fuelType}
                  engineSize={form.engineSize}
                  horsepower={form.horsepower}
                  transmission={form.transmission}
                  onChange={handleEngineChange}
                />
              )}

              {fieldId === 'location' && (
                <CitySelect
                  value={form.location}
                  onChange={handleLocationChange}
                  loadCities={loadCities}
                  placeholder={t('admin.dealers.selectCity')}
                  searchPlaceholder={t('action.search')}
                  emptyMessage={t('admin.cars.citiesLoadError')}
                />
              )}

              {fieldId === 'description' && (
                <div className="space-y-2">
                  <Textarea
                    placeholder={t('car.description.placeholder')}
                    rows={4}
                    value={form.description}
                    onChange={(e) => onChange({ description: e.target.value })}
                  />
                  <div className="flex gap-3">
                    {form.description.trim() && (
                      <button
                        type="button"
                        onClick={finishSelection}
                        className="text-xs font-medium text-primary-600 hover:underline"
                      >
                        {t('action.continue')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => skipField('description')}
                      className="text-xs font-medium text-gray-500 underline-offset-2 hover:text-primary-600 hover:underline"
                    >
                      {t('listing.body.skip')}
                    </button>
                  </div>
                </div>
              )}

              {fieldId === 'media' && (
                <Step3Media
                  form={form}
                  errors={errors}
                  onChange={(patch) => {
                    onChange(patch);
                    const nextUrls = patch.imageUrls ?? form.imageUrls;
                    if (nextUrls.length > 0) finishSelection();
                  }}
                  pendingImages={pendingImages}
                  pendingVideo={pendingVideo}
                  onPendingImagesChange={onPendingImagesChange}
                  onPendingVideoChange={onPendingVideoChange}
                />
              )}
            </ProgressiveSelectionStep>
          );
        })}

        {activeField === 'complete' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-green-100 bg-green-50/60 px-4 py-3 text-sm text-green-800"
          >
            {t('listing.create.readyToPublish')}
          </motion.div>
        )}
      </div>

      {(activeField === 'complete' || isListingFieldComplete('color', form)) && (
        <div className="mt-6 space-y-6 border-t border-gray-100 pt-6">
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
          />

          <AiSuggestionsPanel
            suggestions={suggestions}
            onApply={(patch) => {
              const updates: Partial<ListingFormState> = {};
              if (patch.priceMin != null && patch.priceMax != null) {
                updates.price = String(Math.round((patch.priceMin + patch.priceMax) / 2));
              }
              if (patch.fuelType) updates.fuelType = patch.fuelType;
              if (patch.transmission) updates.transmission = patch.transmission;
              if (patch.description) updates.description = patch.description;
              onChange(updates);
            }}
          />

          {showGuestHint && (
            <p className="text-sm text-gray-500">{t('listing.publish.guestHint')}</p>
          )}
        </div>
      )}
    </LayoutGroup>
  );
}
