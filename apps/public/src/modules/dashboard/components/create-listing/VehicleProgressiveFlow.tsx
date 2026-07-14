'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FuelType, Transmission, VehicleMeta, VehicleModelProfile } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import type { ListingFormState } from './listingFormSchema';
import { resetVehicleCascadeFields } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { MakePicker } from './MakePicker';
import { ModelPickerPanel } from './ModelPickerPanel';
import { BodyTypeMenu } from './BodyTypeMenu';
import { ColorMenu } from './ColorMenu';
import { ModelYearMenu } from './ModelYearMenu';
import { ProgressiveFlowShell } from './ProgressiveFlowShell';
import { ConfirmFieldActions } from './ConfirmFieldActions';
import { useProgressiveFlow } from './useProgressiveFlow';
import { GenerationPicker } from './GenerationPicker';
import { ChipPicker } from './ChipPicker';
import { ExtrasPicker } from './ExtrasPicker';
import { ModificationPicker } from './ModificationPicker';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';
import {
  vehicleFieldDisplayValue,
  vehicleFieldOrder,
  VEHICLE_FIELD_ORDER,
  type VehicleFieldId,
} from './vehicleSelectionFlow';
import { getConditionOptions } from './listingFormIcons';
import { IconSelect } from '@cars/ui/icon-select';
import { mapTurboFuelName, mapTurboTransmissionName } from './turboCatalogMappers';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function VehicleProgressiveFlow({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);
  const [baseProfile, setBaseProfile] = useState<VehicleModelProfile | null>(null);

  const flow = useProgressiveFlow(VEHICLE_FIELD_ORDER, 'make');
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
  const fieldOrder = vehicleFieldOrder(hasCascade);

  const conditionOptions = getConditionOptions();
  const conditionLabel = conditionOptions.find((o) => o.value === form.condition)?.label;

  const yearOptions = profile?.years?.length ? profile.years : (meta?.years ?? []);

  const displayLabels = useMemo(() => {
    const fuel = profile?.fuelTypes?.find((f) => f.id === form.fuelTypeId);
    const gear = profile?.gears?.find((g) => g.id === form.drivetrainId);
    const trans = profile?.transmissions?.find((tr) => tr.id === form.transmissionId);
    const mod = profile?.modifications?.find((m) => m.id === form.modificationId);
    const extrasLabel = meta?.extras
      ?.filter((e) => form.extras.includes(e.id))
      .map((e) => e.name)
      .join(', ');
    return {
      conditionLabel,
      fuelTypeName: fuel?.name,
      drivetrainName: gear?.name,
      transmissionName: trans?.name,
      modificationLabel: mod?.label,
      extrasLabel,
    };
  }, [profile, meta, form.fuelTypeId, form.drivetrainId, form.transmissionId, form.modificationId, form.extras, conditionLabel]);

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
    generation: t('listing.create.generation'),
    fuelType: t('car.fuel'),
    drivetrain: t('listing.create.drivetrain'),
    transmission: t('car.transmission'),
    modification: t('listing.create.modification'),
    seats: t('listing.create.seats'),
    color: t('car.color'),
    market: t('listing.create.market'),
    extras: t('listing.create.extras'),
  };

  const completedItems = fieldOrder.flatMap((fieldId) => {
    if (!flow.confirmedFields.has(fieldId) && !flow.skippedFields.has(fieldId)) return [];
    if (flow.activeField === fieldId) return [];
    return [{
      id: fieldId,
      label: fieldLabels[fieldId],
      value: vehicleFieldDisplayValue(fieldId, form, displayLabels) || '—',
      onEdit: () => flow.beginEdit(fieldId),
    }];
  });

  const activeIndex = flow.activeField === 'complete'
    ? fieldOrder.length
    : fieldOrder.indexOf(flow.activeField as VehicleFieldId);

  function fieldError(field: VehicleFieldId): string | undefined {
    if (field === 'make' && errors.includes('make')) return t('auth.error.required.first');
    if (field === 'model' && errors.includes('model')) return t('auth.error.required.last');
    if (field === 'year' && errors.includes('year')) return t('car.year');
    if (field === 'condition' && errors.includes('condition')) return t('car.condition');
    if (field === 'fuelType' && errors.includes('fuelType')) return t('car.fuel');
    if (field === 'transmission' && errors.includes('transmission')) return t('car.transmission');
    if (field === 'color' && errors.includes('color')) return t('car.color');
    return undefined;
  }

  function handleMakeSelect(make: { id: string; name: string }) {
    onChange({
      make: make.name,
      makeId: make.id,
      model: '',
      modelId: '',
      year: '',
      condition: '',
      color: '',
      marketId: '',
      marketName: '',
      extras: [],
      ...resetVehicleCascadeFields(),
    });
    flow.resetAll();
    flow.finishSelection();
  }

  function handleModelSelect(model: { id: string; name: string }) {
    onChange({
      model: model.name,
      modelId: model.id,
      year: '',
      ...resetVehicleCascadeFields(),
    });
    flow.resetFrom('model');
    flow.finishSelection();
  }

  const activeField = flow.activeField as VehicleFieldId | 'complete';
  const celebratingValue = flow.celebrating
    ? vehicleFieldDisplayValue(flow.celebrating, form, displayLabels) || '—'
    : undefined;

  return (
    <div className="space-y-6">
      <ProgressiveFlowShell
        completedItems={completedItems}
        activeKey={activeField}
        activeLabel={activeField === 'complete' ? '' : fieldLabels[activeField]}
        stepNumber={activeIndex + 1}
        totalSteps={fieldOrder.length}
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
            onChange={(patch) => {
              onChange({ ...patch, ...resetVehicleCascadeFields() });
              flow.finishSelection();
            }}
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
              categories={hasCascade ? profile?.categories : undefined}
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
                });
                flow.finishSelection();
              }}
              autoOpen
              embedded
            />
            <ConfirmFieldActions onSkip={() => flow.skipField('bodyType')} />
          </>
        )}

        {activeField === 'generation' && hasCascade && (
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
              });
              flow.finishSelection();
            }}
          />
        )}

        {activeField === 'fuelType' && (
          <ChipPicker
            options={profile?.fuelTypes ?? meta?.fuelTypes ?? []}
            value={form.fuelTypeId}
            onChange={(opt) => {
              onChange({
                fuelTypeId: opt.id,
                fuelType: mapTurboFuelName(opt.name),
                drivetrainId: '',
                drivetrain: '',
                transmissionId: '',
                modificationId: '',
                transmission: '',
                engineSize: '',
                horsepower: '',
              });
              flow.finishSelection();
            }}
          />
        )}

        {activeField === 'drivetrain' && (
          <ChipPicker
            options={profile?.gears ?? meta?.gears ?? []}
            value={form.drivetrainId}
            onChange={(opt) => {
              onChange({
                drivetrainId: opt.id,
                drivetrain: opt.name,
                transmissionId: '',
                modificationId: '',
                transmission: '',
              });
              flow.finishSelection();
            }}
          />
        )}

        {activeField === 'transmission' && (
          <ChipPicker
            options={profile?.transmissions ?? meta?.transmissions ?? []}
            value={form.transmissionId}
            onChange={(opt) => {
              onChange({
                transmissionId: opt.id,
                transmission: mapTurboTransmissionName(opt.name),
                modificationId: '',
                engineSize: '',
                horsepower: '',
              });
              flow.finishSelection();
            }}
          />
        )}

        {activeField === 'modification' && (
          <ModificationPicker
            modifications={profile?.modifications ?? []}
            value={form.modificationId}
            onChange={(mod) => {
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
              });
              flow.finishSelection();
            }}
          />
        )}

        {activeField === 'seats' && (
          <>
            <div className="flex flex-wrap gap-2">
              {(profile?.seats?.length ? profile.seats : [2, 4, 5, 6, 7, 8]).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    onChange({ seats: String(n) });
                    flow.finishSelection();
                  }}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-medium ${
                    form.seats === String(n)
                      ? 'border-primary-500 bg-primary-500 text-white'
                      : 'border-gray-200 bg-white text-gray-800'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <ConfirmFieldActions onSkip={() => flow.skipField('seats')} />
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

        {activeField === 'market' && meta && (
          <>
            <ChipPicker
              options={meta.markets ?? []}
              value={form.marketId}
              onChange={(opt) => {
                onChange({ marketId: opt.id, marketName: opt.name });
                flow.finishSelection();
              }}
            />
            <ConfirmFieldActions onSkip={() => flow.skipField('market')} />
          </>
        )}

        {activeField === 'extras' && meta && (
          <>
            <ExtrasPicker
              options={meta.extras ?? []}
              value={form.extras}
              onChange={(extras) => onChange({ extras })}
            />
            <ConfirmFieldActions
              onConfirm={() => flow.finishSelection()}
              onSkip={() => flow.skipField('extras')}
            />
          </>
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
