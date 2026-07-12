'use client';

import { useEffect, useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import type { VehicleMeta } from '@cars/types';
import { IconSelect } from '@cars/ui/icon-select';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import type { ListingFormState } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { getConditionOptions } from './listingFormIcons';
import { MakePicker } from './MakePicker';
import { ModelPickerPanel } from './ModelPickerPanel';
import { BodyTypeMenu } from './BodyTypeMenu';
import { ColorMenu } from './ColorMenu';
import { ModelYearMenu } from './ModelYearMenu';
import { ProgressiveSelectionStep } from './ProgressiveSelectionStep';
import {
  firstIncompleteVehicleField,
  isVehicleFieldComplete,
  vehicleFieldDisplayValue,
  type VehicleFieldId,
  VEHICLE_FIELD_ORDER,
} from './vehicleSelectionFlow';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function Step1Vehicle({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);
  const [activeField, setActiveField] = useState<VehicleFieldId | 'complete'>('make');
  const [editingField, setEditingField] = useState<VehicleFieldId | null>(null);
  const [skippedFields, setSkippedFields] = useState<Set<VehicleFieldId>>(new Set());

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    if (editingField) return;
    setActiveField(firstIncompleteVehicleField(form, skippedFields));
  }, [form, editingField, skippedFields]);

  const suggestions = useMemo(
    () => getListingSuggestions({ make: form.make, model: form.model, year: form.year, condition: form.condition }),
    [form.make, form.model, form.year, form.condition],
  );

  const conditionOptions = getConditionOptions();
  const conditionLabel = conditionOptions.find((o) => o.value === form.condition)?.label;

  const yearOptions = meta?.years ?? [];

  function beginEdit(field: VehicleFieldId) {
    setEditingField(field);
    setActiveField(field);
    if (field === 'bodyType') {
      setSkippedFields((prev) => {
        const next = new Set(prev);
        next.delete('bodyType');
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

  function handleYearChange(patch: { year: string; condition?: ListingFormState['condition'] }) {
    onChange(patch);
    finishSelection();
  }

  function handleConditionChange(condition: ListingFormState['condition']) {
    onChange({ condition });
    finishSelection();
  }

  function handleBodyTypeChange(bodyType: string) {
    onChange({ bodyType });
    finishSelection();
  }

  function handleColorChange(color: string) {
    onChange({ color });
    finishSelection();
  }

  function skipBodyType() {
    setSkippedFields((prev) => new Set(prev).add('bodyType'));
    finishSelection();
  }

  const fieldLabels: Record<VehicleFieldId, string> = {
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
  };

  return (
    <LayoutGroup>
      <div className="space-y-3">
        {VEHICLE_FIELD_ORDER.map((fieldId, index) => {
          const completed = isVehicleFieldComplete(fieldId, form);
          const active = activeField === fieldId;
          const displayValue = vehicleFieldDisplayValue(fieldId, form, { conditionLabel });

          return (
            <ProgressiveSelectionStep
              key={fieldId}
              index={index}
              label={fieldLabels[fieldId]}
              value={displayValue}
              completed={completed}
              active={active}
              onEdit={() => beginEdit(fieldId)}
              error={
                (fieldId === 'make' && errors.includes('make') && t('auth.error.required.first'))
                || (fieldId === 'model' && errors.includes('model') && t('auth.error.required.last'))
                || (fieldId === 'year' && errors.includes('year') && t('car.year'))
                || (fieldId === 'condition' && errors.includes('condition') && t('car.condition'))
                || (fieldId === 'color' && errors.includes('color') && t('car.color'))
                || undefined
              }
            >
              {fieldId === 'make' && (
                <MakePicker
                  value={form.make}
                  makeId={form.makeId}
                  onSelect={handleMakeSelect}
                  embedded
                />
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
                  onChange={handleYearChange}
                  autoOpen
                  embedded
                />
              )}

              {fieldId === 'condition' && (
                <IconSelect
                  options={conditionOptions}
                  value={form.condition}
                  onChange={(condition) => handleConditionChange(condition as ListingFormState['condition'])}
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
                    onChange={handleBodyTypeChange}
                    autoOpen
                    embedded
                  />
                  <button
                    type="button"
                    onClick={skipBodyType}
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
                  onChange={handleColorChange}
                  autoOpen
                  embedded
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
            {t('listing.vehicle.complete')}
          </motion.div>
        )}
      </div>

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
    </LayoutGroup>
  );
}
