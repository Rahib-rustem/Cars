// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_fuel_type_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleFuelTypeResponseCWProxy {
  VehicleFuelTypeResponse dependentFields(List<String>? dependentFields);

  VehicleFuelTypeResponse id(String? id);

  VehicleFuelTypeResponse name(String? name);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleFuelTypeResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleFuelTypeResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleFuelTypeResponse call({
    List<String>? dependentFields,
    String? id,
    String? name,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleFuelTypeResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleFuelTypeResponse.copyWith.fieldName(...)`
class _$VehicleFuelTypeResponseCWProxyImpl
    implements _$VehicleFuelTypeResponseCWProxy {
  const _$VehicleFuelTypeResponseCWProxyImpl(this._value);

  final VehicleFuelTypeResponse _value;

  @override
  VehicleFuelTypeResponse dependentFields(List<String>? dependentFields) =>
      this(dependentFields: dependentFields);

  @override
  VehicleFuelTypeResponse id(String? id) => this(id: id);

  @override
  VehicleFuelTypeResponse name(String? name) => this(name: name);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleFuelTypeResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleFuelTypeResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleFuelTypeResponse call({
    Object? dependentFields = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
  }) {
    return VehicleFuelTypeResponse(
      dependentFields: dependentFields == const $CopyWithPlaceholder()
          ? _value.dependentFields
          // ignore: cast_nullable_to_non_nullable
          : dependentFields as List<String>?,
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

extension $VehicleFuelTypeResponseCopyWith on VehicleFuelTypeResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleFuelTypeResponse.copyWith(...)` or like so:`instanceOfVehicleFuelTypeResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleFuelTypeResponseCWProxy get copyWith =>
      _$VehicleFuelTypeResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleFuelTypeResponse _$VehicleFuelTypeResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleFuelTypeResponse', json, ($checkedConvert) {
  final val = VehicleFuelTypeResponse(
    dependentFields: $checkedConvert(
      'dependentFields',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    id: $checkedConvert('id', (v) => v as String?),
    name: $checkedConvert('name', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VehicleFuelTypeResponseToJson(
  VehicleFuelTypeResponse instance,
) => <String, dynamic>{
  'dependentFields': ?instance.dependentFields,
  'id': ?instance.id,
  'name': ?instance.name,
};
