// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_generation_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleGenerationResponseCWProxy {
  VehicleGenerationResponse id(String? id);

  VehicleGenerationResponse name(String? name);

  VehicleGenerationResponse yearsLabel(String? yearsLabel);

  VehicleGenerationResponse yearFrom(int? yearFrom);

  VehicleGenerationResponse yearTo(int? yearTo);

  VehicleGenerationResponse photoUrl(String? photoUrl);

  VehicleGenerationResponse thumbnailUrl(String? thumbnailUrl);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleGenerationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleGenerationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleGenerationResponse call({
    String? id,
    String? name,
    String? yearsLabel,
    int? yearFrom,
    int? yearTo,
    String? photoUrl,
    String? thumbnailUrl,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleGenerationResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleGenerationResponse.copyWith.fieldName(...)`
class _$VehicleGenerationResponseCWProxyImpl
    implements _$VehicleGenerationResponseCWProxy {
  const _$VehicleGenerationResponseCWProxyImpl(this._value);

  final VehicleGenerationResponse _value;

  @override
  VehicleGenerationResponse id(String? id) => this(id: id);

  @override
  VehicleGenerationResponse name(String? name) => this(name: name);

  @override
  VehicleGenerationResponse yearsLabel(String? yearsLabel) =>
      this(yearsLabel: yearsLabel);

  @override
  VehicleGenerationResponse yearFrom(int? yearFrom) => this(yearFrom: yearFrom);

  @override
  VehicleGenerationResponse yearTo(int? yearTo) => this(yearTo: yearTo);

  @override
  VehicleGenerationResponse photoUrl(String? photoUrl) =>
      this(photoUrl: photoUrl);

  @override
  VehicleGenerationResponse thumbnailUrl(String? thumbnailUrl) =>
      this(thumbnailUrl: thumbnailUrl);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleGenerationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleGenerationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleGenerationResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? yearsLabel = const $CopyWithPlaceholder(),
    Object? yearFrom = const $CopyWithPlaceholder(),
    Object? yearTo = const $CopyWithPlaceholder(),
    Object? photoUrl = const $CopyWithPlaceholder(),
    Object? thumbnailUrl = const $CopyWithPlaceholder(),
  }) {
    return VehicleGenerationResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      yearsLabel: yearsLabel == const $CopyWithPlaceholder()
          ? _value.yearsLabel
          // ignore: cast_nullable_to_non_nullable
          : yearsLabel as String?,
      yearFrom: yearFrom == const $CopyWithPlaceholder()
          ? _value.yearFrom
          // ignore: cast_nullable_to_non_nullable
          : yearFrom as int?,
      yearTo: yearTo == const $CopyWithPlaceholder()
          ? _value.yearTo
          // ignore: cast_nullable_to_non_nullable
          : yearTo as int?,
      photoUrl: photoUrl == const $CopyWithPlaceholder()
          ? _value.photoUrl
          // ignore: cast_nullable_to_non_nullable
          : photoUrl as String?,
      thumbnailUrl: thumbnailUrl == const $CopyWithPlaceholder()
          ? _value.thumbnailUrl
          // ignore: cast_nullable_to_non_nullable
          : thumbnailUrl as String?,
    );
  }
}

extension $VehicleGenerationResponseCopyWith on VehicleGenerationResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleGenerationResponse.copyWith(...)` or like so:`instanceOfVehicleGenerationResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleGenerationResponseCWProxy get copyWith =>
      _$VehicleGenerationResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleGenerationResponse _$VehicleGenerationResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleGenerationResponse', json, ($checkedConvert) {
  final val = VehicleGenerationResponse(
    id: $checkedConvert('id', (v) => v as String?),
    name: $checkedConvert('name', (v) => v as String?),
    yearsLabel: $checkedConvert('yearsLabel', (v) => v as String?),
    yearFrom: $checkedConvert('yearFrom', (v) => (v as num?)?.toInt()),
    yearTo: $checkedConvert('yearTo', (v) => (v as num?)?.toInt()),
    photoUrl: $checkedConvert('photoUrl', (v) => v as String?),
    thumbnailUrl: $checkedConvert('thumbnailUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VehicleGenerationResponseToJson(
  VehicleGenerationResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'name': ?instance.name,
  'yearsLabel': ?instance.yearsLabel,
  'yearFrom': ?instance.yearFrom,
  'yearTo': ?instance.yearTo,
  'photoUrl': ?instance.photoUrl,
  'thumbnailUrl': ?instance.thumbnailUrl,
};
