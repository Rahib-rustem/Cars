// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_model_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleModelResponseCWProxy {
  VehicleModelResponse id(String? id);

  VehicleModelResponse name(String? name);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleModelResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleModelResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleModelResponse call({String? id, String? name});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleModelResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleModelResponse.copyWith.fieldName(...)`
class _$VehicleModelResponseCWProxyImpl
    implements _$VehicleModelResponseCWProxy {
  const _$VehicleModelResponseCWProxyImpl(this._value);

  final VehicleModelResponse _value;

  @override
  VehicleModelResponse id(String? id) => this(id: id);

  @override
  VehicleModelResponse name(String? name) => this(name: name);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleModelResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleModelResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleModelResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
  }) {
    return VehicleModelResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
    );
  }
}

extension $VehicleModelResponseCopyWith on VehicleModelResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleModelResponse.copyWith(...)` or like so:`instanceOfVehicleModelResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleModelResponseCWProxy get copyWith =>
      _$VehicleModelResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleModelResponse _$VehicleModelResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleModelResponse', json, ($checkedConvert) {
  final val = VehicleModelResponse(
    id: $checkedConvert('id', (v) => v as String?),
    name: $checkedConvert('name', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VehicleModelResponseToJson(
  VehicleModelResponse instance,
) => <String, dynamic>{'id': ?instance.id, 'name': ?instance.name};
