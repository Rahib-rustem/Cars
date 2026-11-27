'use client';

import type { FuelType, Transmission, VehicleMeta, VehicleModelProfile } from '@cars/types';
import { Button, cn, Input } from '@cars/ui';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { ChipPicker } from './ChipPicker';
import { ExtrasPicker } from './ExtrasPicker';
import { ModificationPicker } from './ModificationPicker';
import { mapCatalogFuelName, mapCatalogTransmissionName } from './catalogMappers';
import { modificationSeatChoices, seatsAfterModificationPick } from './modificationSeats';
import type { ListingFormState } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  profile: VehicleModelProfile;
  meta: VehicleMeta | null;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

/** Same catalog-backed pickers used during create (year/generation scoped). */
export function CascadeSpecFields({ form, profile, meta, errors, onChange }: Props) {
  const { t } = useListingFormI18n();
  const selectedMod = profile.modifications?.find((m) => m.id === form.modificationId);
  const modSeats = modificationSeatChoices(selectedMod);
  // a chosen modification offers exactly the source's seat counts for it
  const seats = modSeats.length ? modSeats : profile.seats?.length ? profile.seats : [2, 4, 5, 6, 7, 8];
  const extras = meta?.extras ?? [];

  return (
    <div className="space-y-5 sm:col-span-2">
      {(profile.fuelTypes?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            {t('car.fuel')} <span className="text-red-500">*</span>
          </p>
          <ChipPicker
            options={profile.fuelTypes ?? []}
            value={form.fuelTypeId}
            onChange={(opt) => {
              onChange({
                fuelTypeId: opt.id,
                fuelType: mapCatalogFuelName(opt.name) as FuelType | '',
                drivetrainId: '',
                drivetrain: '',
                transmissionId: '',
                modificationId: '',
                transmission: '',
                engineSize: '',
                horsepower: '',
              });
            }}
          />
          {errors.includes('fuelType') && (
            <p className="text-xs text-red-600">{t('car.fuel')}</p>
          )}
        </div>
      )}

      {(profile.gears?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">{t('listing.create.drivetrain')}</p>
          <ChipPicker
            options={profile.gears ?? []}
            value={form.drivetrainId}
            onChange={(opt) => {
              onChange({
                drivetrainId: opt.id,
                drivetrain: opt.name,
                transmissionId: '',
                modificationId: '',
                transmission: '',
                engineSize: '',
                horsepower: '',
              });
            }}
          />
        </div>
      )}

      {(profile.transmissions?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            {t('car.transmission')} <span className="text-red-500">*</span>
          </p>
          <ChipPicker
            options={profile.transmissions ?? []}
            value={form.transmissionId}
            onChange={(opt) => {
              onChange({
                transmissionId: opt.id,
                transmission: mapCatalogTransmissionName(opt.name) as Transmission | '',
                modificationId: '',
                engineSize: '',
                horsepower: '',
              });
            }}
          />
          {errors.includes('transmission') && (
            <p className="text-xs text-red-600">{t('car.transmission')}</p>
          )}
        </div>
      )}

      {(profile.modifications?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">{t('listing.create.modification')}</p>
          <ModificationPicker
            modifications={profile.modifications ?? []}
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
                engineSize:
                  mod.engineCapacityLiters != null
                    ? String(mod.engineCapacityLiters)
                    : form.engineSize,
                horsepower: mod.powerHp != null ? String(mod.powerHp) : form.horsepower,
                seats: seatsAfterModificationPick(mod, form.seats),
                doors: mod.doors != null ? String(mod.doors) : form.doors,
              });
            }}
          />
        </div>
      )}

      {/* A handful of catalog modifications (mostly rare/exotic makes) don't carry a doors
          value — istifadəçi: "hazır data gəlmirsə manual input göstəririk" — only shows when
          the catalog genuinely left it blank, same fix as the create-listing form's. */}
      {form.modificationId && !form.doors.trim() && (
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

      <div className="space-y-2">
        <p className="text-sm font-medium text-gray-700">{t('listing.create.seats')}</p>
        <div className="flex flex-wrap gap-2">
          {seats.map((n) => (
            <Button
              key={n}
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onChange({ seats: String(n) })}
              className={cn(
                'rounded-full border text-sm font-medium shadow-none',
                form.seats === String(n)
                  ? 'border-primary-500 bg-primary-500 text-white hover:bg-primary-500 hover:text-white'
                  : 'border-gray-200 bg-white text-gray-800',
              )}
            >
              {n}
            </Button>
          ))}
        </div>
      </div>

      {extras.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">{t('listing.create.extras')}</p>
          <ExtrasPicker
            options={extras}
            value={form.extras}
            onChange={(next) => onChange({ extras: next })}
          />
        </div>
      )}
    </div>
  );
}
