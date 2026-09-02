import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';

String? catalogFuelTypeLabel(AppLocalizations l10n, String? fuelType) {
  if (fuelType == null || fuelType.isEmpty) return null;
  return switch (fuelType) {
    'GASOLINE' => l10n.catalogFuelGasoline,
    'DIESEL' => l10n.catalogFuelDiesel,
    'ELECTRIC' => l10n.catalogFuelElectric,
    'HYBRID' => l10n.catalogFuelHybrid,
    'PLUG_IN_HYBRID' => l10n.catalogFuelPlugInHybrid,
    'LPG' => l10n.catalogFuelLpg,
    'CNG' => l10n.catalogFuelCng,
    _ => null,
  };
}

String? catalogTransmissionLabel(AppLocalizations l10n, String? transmission) {
  if (transmission == null || transmission.isEmpty) return null;
  return switch (transmission) {
    'MANUAL' => l10n.catalogTransmissionManual,
    'AUTOMATIC' => l10n.catalogTransmissionAutomatic,
    'CVT' => l10n.catalogTransmissionCvt,
    'SEMI_AUTOMATIC' => l10n.catalogTransmissionSemiAutomatic,
    _ => null,
  };
}
