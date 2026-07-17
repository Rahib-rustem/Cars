'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { Input } from '@/design-system';
import { RichTextEditor } from '@cars/ui/rich-text-editor';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { CityGridPicker } from './CityGridPicker';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import { getRichTextEditorLabels } from '@/shared/utils/richTextEditorLabels';
import type { ListingFormState } from './listingFormSchema';
import { deriveConditionFromMileage } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { EngineSpecCascade } from './EngineSpecCascade';
import { StackedFlowShell, type StackedFlowRow } from './StackedFlowShell';
import { ConfirmFieldActions } from './ConfirmFieldActions';
import { useProgressiveFlow } from './useProgressiveFlow';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';
import { useAdvanceOnBlur } from './useAutoAdvanceWhenValid';
import { useSalonActive } from '@/modules/dashboard/hooks/useSalonActive';
import {
  clearSpecsFieldsFrom,
  isSpecsFieldComplete,
  specsFieldDisplayValue,
  specsFieldOrder,
  type SpecsFieldId,
} from './specsSelectionFlow';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

export function SpecsProgressiveFlow({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const salonActive = useSalonActive();
  const { profile } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);
  const fieldOrder = useMemo(() => specsFieldOrder(hasCascade), [hasCascade]);
  const flow = useProgressiveFlow(fieldOrder, 'price');

  useEffect(() => {
    if (!salonActive && form.availableByOrder) {
      onChange({ availableByOrder: false });
    }
  }, [salonActive, form.availableByOrder, onChange]);

  const displayLabels = useMemo(
    () => ({
      fuel: form.fuelType ? FUEL_TYPE_LABELS[form.fuelType] : undefined,
      transmission: form.transmission ? TRANSMISSION_LABELS[form.transmission] : undefined,
    }),
    [form.fuelType, form.transmission],
  );

  const suggestions = useMemo(
    () => getListingSuggestions({
      make: form.make,
      model: form.model,
      year: form.year,
      condition: deriveConditionFromMileage(form.mileage),
    }),
    [form.make, form.model, form.year, form.mileage],
  );

  const fieldLabels: Record<SpecsFieldId, string> = {
    price: `${t('car.price')} (AZN)`,
    mileage: `${t('car.mileage')} (km)`,
    engineSpecs: t('listing.create.step.specs'),
    location: t('car.location'),
    description: t('car.description'),
  };

  const activeField = flow.activeField as SpecsFieldId | 'complete';

  const handleEditField = useCallback((field: SpecsFieldId) => {
    onChange(clearSpecsFieldsFrom(field));
    flow.beginEdit(field);
  }, [flow, onChange]);

  const priceValid = Boolean(form.price && Number(form.price) > 0);
  const mileageValid = form.mileage !== '' && Number(form.mileage) >= 0;

  const priceAdvance = useAdvanceOnBlur(priceValid, flow.finishSelection, activeField === 'price');
  const mileageAdvance = useAdvanceOnBlur(mileageValid, flow.finishSelection, activeField === 'mileage');

  useEffect(() => {
    if (activeField !== 'engineSpecs' && activeField !== 'location') return;
    if (isSpecsFieldComplete(activeField, form)) {
      flow.finishSelection();
    }
  }, [activeField, form, flow]);

  function fieldError(field: SpecsFieldId): string | undefined {
    if (field === 'price' && errors.includes('price')) return t('car.price');
    if (field === 'mileage' && errors.includes('mileage')) return t('car.mileage');
    if (field === 'engineSpecs' && errors.includes('fuelType')) return t('car.fuel');
    if (field === 'engineSpecs' && errors.includes('transmission')) return t('car.transmission');
    if (field === 'location' && errors.includes('location')) return t('car.location');
    return undefined;
  }

  function handleEngineSpecsChange(patch: Partial<ListingFormState>) {
    const next = { ...form, ...patch };
    onChange(patch);
    if (isSpecsFieldComplete('engineSpecs', next)) {
      flow.finishSelection();
    }
  }

  function renderFieldContent(fieldId: SpecsFieldId) {
    switch (fieldId) {
      case 'price':
        return (
          <Input
            type="number"
            placeholder="25000"
            min={0}
            value={form.price}
            onChange={(e) => onChange({ price: e.target.value })}
            onBlur={priceAdvance.onBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && priceValid) flow.finishSelection();
            }}
            autoFocus
          />
        );
      case 'mileage':
        return (
          <Input
            type="number"
            placeholder="80000"
            min={0}
            value={form.mileage}
            onChange={(e) => onChange({ mileage: e.target.value })}
            onBlur={mileageAdvance.onBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && mileageValid) flow.finishSelection();
            }}
            autoFocus
          />
        );
      case 'engineSpecs':
        return (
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
            onChange={handleEngineSpecsChange}
          />
        );
      case 'location':
        return (
          <CityGridPicker
            value={form.location}
            onChange={(location) => {
              onChange({ location });
              if (location.trim()) flow.finishSelection();
            }}
            error={fieldError('location')}
          />
        );
      case 'description':
        return (
          <>
            <RichTextEditor
              placeholder={t('car.description.placeholder')}
              value={form.description}
              onChange={(description) => onChange({ description })}
              labels={getRichTextEditorLabels(t)}
              minHeight={140}
            />
            <ConfirmFieldActions onConfirm={() => flow.finishSelection()} />
          </>
        );
      default:
        return null;
    }
  }

  const rows: StackedFlowRow[] = useMemo(() => {
    const result: StackedFlowRow[] = [];
    for (const fieldId of fieldOrder) {
      const confirmed = flow.confirmedFields.has(fieldId);
      const active = activeField === fieldId;
      if (!confirmed && !active) break;

      result.push({
        id: fieldId,
        label: fieldLabels[fieldId],
        value: confirmed
          ? specsFieldDisplayValue(fieldId, form, displayLabels) || '—'
          : undefined,
        isActive: active,
        onClear: confirmed ? () => handleEditField(fieldId) : undefined,
        children: active ? renderFieldContent(fieldId) : undefined,
      });
    }
    return result;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldOrder, flow.confirmedFields, activeField, form, displayLabels, fieldLabels, handleEditField]);

  return (
    <div className="space-y-6">
      <StackedFlowShell
        rows={rows}
        error={activeField !== 'complete' ? fieldError(activeField) : undefined}
      />

      {activeField === 'complete' && (
        <>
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
        </>
      )}
    </div>
  );
}
