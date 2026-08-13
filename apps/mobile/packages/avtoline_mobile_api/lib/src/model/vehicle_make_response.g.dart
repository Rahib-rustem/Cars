// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_make_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleMakeResponseCWProxy {
  VehicleMakeResponse id(String? id);

  VehicleMakeResponse name(String? name);

  VehicleMakeResponse logoUrl(String? logoUrl);

  VehicleMakeResponse modelCount(int? modelCount);

  VehicleMakeResponse popular(bool? popular);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleMakeResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleMakeResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleMakeResponse call({
    String? id,
    String? name,
    String? logoUrl,
    int? modelCount,
    bool? popular,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleMakeResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleMakeResponse.copyWith.fieldName(...)`
class _$VehicleMakeResponseCWProxyImpl implements _$VehicleMakeResponseCWProxy {
  const _$VehicleMakeResponseCWProxyImpl(this._value);

  final VehicleMakeResponse _value;

  @override
  VehicleMakeResponse id(String? id) => this(id: id);

  @override
  VehicleMakeResponse name(String? name) => this(name: name);

  @override
  VehicleMakeResponse logoUrl(String? logoUrl) => this(logoUrl: logoUrl);

  @override
  VehicleMakeResponse modelCount(int? modelCount) =>
      this(modelCount: modelCount);

  @override
  VehicleMakeResponse popular(bool? popular) => this(popular: popular);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleMakeResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleMakeResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleMakeResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? logoUrl = const $CopyWithPlaceholder(),
    Object? modelCount = const $CopyWithPlaceholder(),
    Object? popular = const $CopyWithPlaceholder(),
  }) {
    return VehicleMakeResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      logoUrl: logoUrl == const $CopyWithPlaceholder()
          ? _value.logoUrl
          // ignore: cast_nullable_to_non_nullable
          : logoUrl as String?,
      modelCount: modelCount == const $CopyWithPlaceholder()
          ? _value.modelCount
          // ignore: cast_nullable_to_non_nullable
          : modelCount as int?,
      popular: popular == const $CopyWithPlaceholder()
          ? _value.popular
          // ignore: cast_nullable_to_non_nullable
          : popular as bool?,
    );
  }
}

extension $VehicleMakeResponseCopyWith on VehicleMakeResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleMakeResponse.copyWith(...)` or like so:`instanceOfVehicleMakeResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleMakeResponseCWProxy get copyWith =>
      _$VehicleMakeResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleMakeResponse _$VehicleMakeResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('VehicleMakeResponse', json, ($checkedConvert) {
      final val = VehicleMakeResponse(
        id: $checkedConvert('id', (v) => v as String?),
        name: $checkedConvert('name', (v) => v as String?),
        logoUrl: $checkedConvert('logoUrl', (v) => v as String?),
        modelCount: $checkedConvert('modelCount', (v) => (v as num?)?.toInt()),
        popular: $checkedConvert('popular', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$VehicleMakeResponseToJson(
  VehicleMakeResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'name': ?instance.name,
  'logoUrl': ?instance.logoUrl,
  'modelCount': ?instance.modelCount,
  'popular': ?instance.popular,
};
