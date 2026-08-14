import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

CreateCarRequestFuelTypeEnum? mapListingFuelType(String? name) {
  final value = name?.trim().toLowerCase() ?? '';
  if (value.contains('benzin')) return CreateCarRequestFuelTypeEnum.GASOLINE;
  if (value.contains('dizel')) return CreateCarRequestFuelTypeEnum.DIESEL;
  // "Elektro" is the catalog's own wording; "Elektrik" is the fallback
  // list's (see _fallbackFuelTypes) — both mean electric.
  if (value.contains('elektro') || value.contains('elektrik')) {
    return CreateCarRequestFuelTypeEnum.ELECTRIC;
  }
  if (value.contains('plug-in')) {
    return CreateCarRequestFuelTypeEnum.PLUG_IN_HYBRID;
  }
  if (value.contains('hibrid')) return CreateCarRequestFuelTypeEnum.HYBRID;
  if (value.contains('qaz') || value.contains('lpg')) {
    return CreateCarRequestFuelTypeEnum.LPG;
  }
  if (value.contains('cng')) return CreateCarRequestFuelTypeEnum.CNG;
  if (value.contains('hidrogen')) return CreateCarRequestFuelTypeEnum.CNG;
  return null;
}

CreateCarRequestTransmissionEnum? mapListingTransmission(String? name) {
  final value = name?.trim().toLowerCase() ?? '';
  // Checked before the plain "avtomat" match below, since "yarıavtomat"
  // ("semi-automatic") contains "avtomat" as a substring and would
  // otherwise be misread as full automatic.
  if (value.contains('yarıavtomat') || value.contains('robot')) {
    return CreateCarRequestTransmissionEnum.SEMI_AUTOMATIC;
  }
  if (value.contains('mexaniki') || value.contains('(mt)')) {
    return CreateCarRequestTransmissionEnum.MANUAL;
  }
  if (value.contains('variator')) return CreateCarRequestTransmissionEnum.CVT;
  if (value.contains('avtomat') ||
      value.contains('(at)') ||
      value.contains('dht') ||
      value.contains('reduktor')) {
    return CreateCarRequestTransmissionEnum.AUTOMATIC;
  }
  return null;
}
