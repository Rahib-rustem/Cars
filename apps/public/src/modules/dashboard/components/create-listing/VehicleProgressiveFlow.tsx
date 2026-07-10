'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { ProgressiveFlowShell } from './ProgressiveFlowShell';
import { ConfirmFieldActions } from './ConfirmFieldActions';
import { useProgressiveFlow } from './useProgressiveFlow';
import {
  vehicleFieldDisplayValue,
  VEHICLE_FIELD_ORDER,
  type VehicleFieldId,
} from './vehicleSelectionFlow';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function VehicleProgressiveFlow({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);

  const flow = useProgressiveFlow(VEHICLE_FIELD_ORDER, 'make');

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, []);

  const conditionOptions = getConditionOptions();
  const conditionLabel = conditionOptions.find((o) => o.value === form.condition)?.label;
  const yearOptions = meta?.years ?? [];

  const suggestions = useMemo(
    () => getListingSuggestions({ make: form.make, model: form.model, year: form.year, condition: form.condition }),
    [form.make, form.model, form.year, form.condition],
  );

  const fieldLabels: Record<VehicleFieldId, string> = {
    make: t('car.make'),
    model: t('car.model'),
    year: t('car.year'),
    condition: t('car.condition'),
    bodyType: t('car.body'),
    color: t('car.color'),
  };

  const completedItems = VEHICLE_FIELD_ORDER.flatMap((fieldId) => {
    if (!flow.confirmedFields.has(fieldId) && !(fieldId === 'bodyType' && flow.skippedFields.has('bodyType'))) {
      return [];
    }
    if (flow.activeField === fieldId) return [];
    return [{
      id: fieldId,
      label: fieldLabels[fieldId],
      value: vehicleFieldDisplayValue(fieldId, form, conditionLabel)
        || (fieldId === 'bodyType' ? '—' : ''),
      onEdit: () => flow.beginEdit(fieldId),
    }];
  });

  const activeIndex = flow.activeField === 'complete'
    ? VEHICLE_FIELD_ORDER.length
    : VEHICLE_FIELD_ORDER.indexOf(flow.activeField as VehicleFieldId);

  function fieldError(field: VehicleFieldId): string | undefined {
    if (field === 'make' && errors.includes('make')) return t('auth.error.required.first');
    if (field === 'model' && errors.includes('model')) return t('auth.error.required.last');
    if (field === 'year' && errors.includes('year')) return t('car.year');
    if (field === 'condition' && errors.includes('condition')) return t('car.condition');
    if (field === 'color' && errors.includes('color')) return t('car.color');
    return undefined;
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
    flow.resetAll();
    flow.finishSelection();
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
    flow.resetFrom('model');
    flow.finishSelection();
  }

  const activeField = flow.activeField as VehicleFieldId | 'complete';
  const celebratingValue = flow.celebrating
    ? vehicleFieldDisplayValue(flow.celebrating, form, conditionLabel) || '—'
    : undefined;

  return (
    <div className="space-y-6">
      <ProgressiveFlowShell
        completedItems={completedItems}
        activeKey={activeField}
        activeLabel={activeField === 'complete' ? '' : fieldLabels[activeField]}
        stepNumber={activeIndex + 1}
        totalSteps={VEHICLE_FIELD_ORDER.length}
        completeMessage={activeField === 'complete' ? t('listing.vehicle.complete') : undefined}
        error={activeField !== 'complete' ? fieldError(activeField) : undefined}
        celebrating={Boolean(flow.celebrating)}
        celebratingValue={celebratingValue}
        lastConfirmedId={flow.lastConfirmed}
      >
        {activeField === 'make' && (
          <MakePicker value={form.make} makeId={form.makeId} onSelect={handleMakeSelect} embedded />
        )}

        {activeField === 'model' && form.makeId && (
          <ModelPickerPanel
            makeId={form.makeId}
            makeName={form.make}
            value={form.model}
            modelId={form.modelId}
            onSelect={handleModelSelect}
            embedded
          />
        )}

        {activeField === 'year' && (
          <ModelYearMenu
            makeId={form.makeId}
            modelId={form.modelId}
            modelName={form.model}
            value={form.year}
            condition={form.condition}
            fallbackYears={yearOptions}
            onChange={(patch) => { onChange(patch); flow.finishSelection(); }}
            autoOpen
            embedded
          />
        )}

        {activeField === 'condition' && (
          <IconSelect
            options={conditionOptions}
            value={form.condition}
            onChange={(condition) => {
              onChange({ condition: condition as ListingFormState['condition'] });
              flow.finishSelection();
            }}
            placeholder={t('action.filter')}
          />
        )}

        {activeField === 'bodyType' && (
          <>
            <BodyTypeMenu
              makeId={form.makeId}
              modelId={form.modelId}
              modelName={form.model}
              value={form.bodyType}
              onChange={(bodyType) => { onChange({ bodyType }); flow.finishSelection(); }}
              autoOpen
              embedded
            />
            <ConfirmFieldActions onSkip={() => flow.skipField('bodyType')} />
          </>
        )}

        {activeField === 'color' && meta && (
          <ColorMenu
            colors={meta.colors}
            value={form.color}
            onChange={(color) => { onChange({ color }); flow.finishSelection(); }}
            autoOpen
            embedded
          />
        )}
      </ProgressiveFlowShell>

      {activeField === 'complete' && (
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
      )}
    </div>
  );
}
