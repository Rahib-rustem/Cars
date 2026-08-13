// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_variant_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleVariantResponseCWProxy {
  VehicleVariantResponse sourceFuelTypeId(String? sourceFuelTypeId);

  VehicleVariantResponse sourceFuelTypeName(String? sourceFuelTypeName);

  VehicleVariantResponse fuelType(String? fuelType);

  VehicleVariantResponse engineVolume(int? engineVolume);

  VehicleVariantResponse power(int? power);

  VehicleVariantResponse batteryCapacity(double? batteryCapacity);

  VehicleVariantResponse sourceTransmissionId(String? sourceTransmissionId);

  VehicleVariantResponse sourceTransmissionName(String? sourceTransmissionName);

  VehicleVariantResponse transmission(String? transmission);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleVariantResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleVariantResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleVariantResponse call({
    String? sourceFuelTypeId,
    String? sourceFuelTypeName,
    String? fuelType,
    int? engineVolume,
    int? power,
    double? batteryCapacity,
    String? sourceTransmissionId,
    String? sourceTransmissionName,
    String? transmission,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleVariantResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleVariantResponse.copyWith.fieldName(...)`
class _$VehicleVariantResponseCWProxyImpl
    implements _$VehicleVariantResponseCWProxy {
  const _$VehicleVariantResponseCWProxyImpl(this._value);

  final VehicleVariantResponse _value;

  @override
  VehicleVariantResponse sourceFuelTypeId(String? sourceFuelTypeId) =>
      this(sourceFuelTypeId: sourceFuelTypeId);

  @override
  VehicleVariantResponse sourceFuelTypeName(String? sourceFuelTypeName) =>
      this(sourceFuelTypeName: sourceFuelTypeName);

  @override
  VehicleVariantResponse fuelType(String? fuelType) => this(fuelType: fuelType);

  @override
  VehicleVariantResponse engineVolume(int? engineVolume) =>
      this(engineVolume: engineVolume);

  @override
  VehicleVariantResponse power(int? power) => this(power: power);

  @override
  VehicleVariantResponse batteryCapacity(double? batteryCapacity) =>
      this(batteryCapacity: batteryCapacity);

  @override
  VehicleVariantResponse sourceTransmissionId(String? sourceTransmissionId) =>
      this(sourceTransmissionId: sourceTransmissionId);

  @override
  VehicleVariantResponse sourceTransmissionName(
    String? sourceTransmissionName,
  ) => this(sourceTransmissionName: sourceTransmissionName);

  @override
  VehicleVariantResponse transmission(String? transmission) =>
      this(transmission: transmission);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleVariantResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleVariantResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleVariantResponse call({
    Object? sourceFuelTypeId = const $CopyWithPlaceholder(),
    Object? sourceFuelTypeName = const $CopyWithPlaceholder(),
    Object? fuelType = const $CopyWithPlaceholder(),
    Object? engineVolume = const $CopyWithPlaceholder(),
    Object? power = const $CopyWithPlaceholder(),
    Object? batteryCapacity = const $CopyWithPlaceholder(),
    Object? sourceTransmissionId = const $CopyWithPlaceholder(),
    Object? sourceTransmissionName = const $CopyWithPlaceholder(),
    Object? transmission = const $CopyWithPlaceholder(),
  }) {
    return VehicleVariantResponse(
      sourceFuelTypeId: sourceFuelTypeId == const $CopyWithPlaceholder()
          ? _value.sourceFuelTypeId
          // ignore: cast_nullable_to_non_nullable
          : sourceFuelTypeId as String?,
      sourceFuelTypeName: sourceFuelTypeName == const $CopyWithPlaceholder()
          ? _value.sourceFuelTypeName
          // ignore: cast_nullable_to_non_nullable
          : sourceFuelTypeName as String?,
      fuelType: fuelType == const $CopyWithPlaceholder()
          ? _value.fuelType
          // ignore: cast_nullable_to_non_nullable
          : fuelType as String?,
      engineVolume: engineVolume == const $CopyWithPlaceholder()
          ? _value.engineVolume
          // ignore: cast_nullable_to_non_nullable
          : engineVolume as int?,
      power: power == const $CopyWithPlaceholder()
          ? _value.power
          // ignore: cast_nullable_to_non_nullable
          : power as int?,
      batteryCapacity: batteryCapacity == const $CopyWithPlaceholder()
          ? _value.batteryCapacity
          // ignore: cast_nullable_to_non_nullable
          : batteryCapacity as double?,
      sourceTransmissionId: sourceTransmissionId == const $CopyWithPlaceholder()
          ? _value.sourceTransmissionId
          // ignore: cast_nullable_to_non_nullable
          : sourceTransmissionId as String?,
      sourceTransmissionName:
          sourceTransmissionName == const $CopyWithPlaceholder()
          ? _value.sourceTransmissionName
          // ignore: cast_nullable_to_non_nullable
          : sourceTransmissionName as String?,
      transmission: transmission == const $CopyWithPlaceholder()
          ? _value.transmission
          // ignore: cast_nullable_to_non_nullable
          : transmission as String?,
    );
  }
}

extension $VehicleVariantResponseCopyWith on VehicleVariantResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleVariantResponse.copyWith(...)` or like so:`instanceOfVehicleVariantResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleVariantResponseCWProxy get copyWith =>
      _$VehicleVariantResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleVariantResponse _$VehicleVariantResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleVariantResponse', json, ($checkedConvert) {
  final val = VehicleVariantResponse(
    sourceFuelTypeId: $checkedConvert('sourceFuelTypeId', (v) => v as String?),
    sourceFuelTypeName: $checkedConvert(
      'sourceFuelTypeName',
      (v) => v as String?,
    ),
    fuelType: $checkedConvert('fuelType', (v) => v as String?),
    engineVolume: $checkedConvert('engineVolume', (v) => (v as num?)?.toInt()),
    power: $checkedConvert('power', (v) => (v as num?)?.toInt()),
    batteryCapacity: $checkedConvert(
      'batteryCapacity',
      (v) => (v as num?)?.toDouble(),
    ),
    sourceTransmissionId: $checkedConvert(
      'sourceTransmissionId',
      (v) => v as String?,
    ),
    sourceTransmissionName: $checkedConvert(
      'sourceTransmissionName',
      (v) => v as String?,
    ),
    transmission: $checkedConvert('transmission', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VehicleVariantResponseToJson(
  VehicleVariantResponse instance,
) => <String, dynamic>{
  'sourceFuelTypeId': ?instance.sourceFuelTypeId,
  'sourceFuelTypeName': ?instance.sourceFuelTypeName,
  'fuelType': ?instance.fuelType,
  'engineVolume': ?instance.engineVolume,
  'power': ?instance.power,
  'batteryCapacity': ?instance.batteryCapacity,
  'sourceTransmissionId': ?instance.sourceTransmissionId,
  'sourceTransmissionName': ?instance.sourceTransmissionName,
  'transmission': ?instance.transmission,
};
