import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

CreateCarRequestFuelTypeEnum? mapListingFuelType(String? name) {
  final value = name?.trim().toLowerCase() ?? '';
  if (value.contains('benzin')) return CreateCarRequestFuelTypeEnum.GASOLINE;
  if (value.contains('dizel')) return CreateCarRequestFuelTypeEnum.DIESEL;
  if (value.contains('elektro')) return CreateCarRequestFuelTypeEnum.ELECTRIC;
  if (value.contains('plug-in')) {
    return CreateCarRequestFuelTypeEnum.PLUG_IN_HYBRID;
  }
  if (value.contains('hibrid')) return CreateCarRequestFuelTypeEnum.HYBRID;
  if (value.contains('qaz')) return CreateCarRequestFuelTypeEnum.LPG;
  if (value.contains('hidrogen')) return CreateCarRequestFuelTypeEnum.CNG;
  return null;
}

CreateCarRequestTransmissionEnum? mapListingTransmission(String? name) {
  final value = name?.trim().toLowerCase() ?? '';
  if (value.contains('mexaniki') || value.contains('(mt)')) {
    return CreateCarRequestTransmissionEnum.MANUAL;
  }
  if (value.contains('variator')) return CreateCarRequestTransmissionEnum.CVT;
  if (value.contains('robot')) {
    return CreateCarRequestTransmissionEnum.SEMI_AUTOMATIC;
  }
  if (value.contains('avtomat') ||
      value.contains('(at)') ||
      value.contains('dht') ||
      value.contains('reduktor')) {
    return CreateCarRequestTransmissionEnum.AUTOMATIC;
  }
  return null;
}
