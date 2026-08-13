// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_option_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleOptionResponseCWProxy {
  VehicleOptionResponse id(String? id);

  VehicleOptionResponse name(String? name);

  VehicleOptionResponse iconUrl(String? iconUrl);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleOptionResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleOptionResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleOptionResponse call({String? id, String? name, String? iconUrl});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleOptionResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleOptionResponse.copyWith.fieldName(...)`
class _$VehicleOptionResponseCWProxyImpl
    implements _$VehicleOptionResponseCWProxy {
  const _$VehicleOptionResponseCWProxyImpl(this._value);

  final VehicleOptionResponse _value;

  @override
  VehicleOptionResponse id(String? id) => this(id: id);

  @override
  VehicleOptionResponse name(String? name) => this(name: name);

  @override
  VehicleOptionResponse iconUrl(String? iconUrl) => this(iconUrl: iconUrl);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleOptionResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleOptionResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleOptionResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? iconUrl = const $CopyWithPlaceholder(),
  }) {
    return VehicleOptionResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      iconUrl: iconUrl == const $CopyWithPlaceholder()
          ? _value.iconUrl
          // ignore: cast_nullable_to_non_nullable
          : iconUrl as String?,
    );
  }
}

extension $VehicleOptionResponseCopyWith on VehicleOptionResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleOptionResponse.copyWith(...)` or like so:`instanceOfVehicleOptionResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleOptionResponseCWProxy get copyWith =>
      _$VehicleOptionResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleOptionResponse _$VehicleOptionResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleOptionResponse', json, ($checkedConvert) {
  final val = VehicleOptionResponse(
    id: $checkedConvert('id', (v) => v as String?),
    name: $checkedConvert('name', (v) => v as String?),
    iconUrl: $checkedConvert('iconUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VehicleOptionResponseToJson(
  VehicleOptionResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'name': ?instance.name,
  'iconUrl': ?instance.iconUrl,
};
