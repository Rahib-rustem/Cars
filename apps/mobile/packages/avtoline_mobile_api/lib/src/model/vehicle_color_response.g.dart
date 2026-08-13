// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_color_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleColorResponseCWProxy {
  VehicleColorResponse id(String? id);

  VehicleColorResponse name(String? name);

  VehicleColorResponse hex(String? hex);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleColorResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleColorResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleColorResponse call({String? id, String? name, String? hex});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleColorResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleColorResponse.copyWith.fieldName(...)`
class _$VehicleColorResponseCWProxyImpl
    implements _$VehicleColorResponseCWProxy {
  const _$VehicleColorResponseCWProxyImpl(this._value);

  final VehicleColorResponse _value;

  @override
  VehicleColorResponse id(String? id) => this(id: id);

  @override
  VehicleColorResponse name(String? name) => this(name: name);

  @override
  VehicleColorResponse hex(String? hex) => this(hex: hex);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleColorResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleColorResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleColorResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? hex = const $CopyWithPlaceholder(),
  }) {
    return VehicleColorResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      hex: hex == const $CopyWithPlaceholder()
          ? _value.hex
          // ignore: cast_nullable_to_non_nullable
          : hex as String?,
    );
  }
}

extension $VehicleColorResponseCopyWith on VehicleColorResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleColorResponse.copyWith(...)` or like so:`instanceOfVehicleColorResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleColorResponseCWProxy get copyWith =>
      _$VehicleColorResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleColorResponse _$VehicleColorResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleColorResponse', json, ($checkedConvert) {
  final val = VehicleColorResponse(
    id: $checkedConvert('id', (v) => v as String?),
    name: $checkedConvert('name', (v) => v as String?),
    hex: $checkedConvert('hex', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VehicleColorResponseToJson(
  VehicleColorResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'name': ?instance.name,
  'hex': ?instance.hex,
};
