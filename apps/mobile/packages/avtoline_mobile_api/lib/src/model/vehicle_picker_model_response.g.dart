// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_picker_model_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehiclePickerModelResponseCWProxy {
  VehiclePickerModelResponse id(String? id);

  VehiclePickerModelResponse matchedModel(String? matchedModel);

  VehiclePickerModelResponse memberModels(List<String>? memberModels);

  VehiclePickerModelResponse name(String? name);

  VehiclePickerModelResponse series(bool? series);

  VehiclePickerModelResponse suggested(bool? suggested);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehiclePickerModelResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehiclePickerModelResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehiclePickerModelResponse call({
    String? id,
    String? matchedModel,
    List<String>? memberModels,
    String? name,
    bool? series,
    bool? suggested,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehiclePickerModelResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehiclePickerModelResponse.copyWith.fieldName(...)`
class _$VehiclePickerModelResponseCWProxyImpl
    implements _$VehiclePickerModelResponseCWProxy {
  const _$VehiclePickerModelResponseCWProxyImpl(this._value);

  final VehiclePickerModelResponse _value;

  @override
  VehiclePickerModelResponse id(String? id) => this(id: id);

  @override
  VehiclePickerModelResponse matchedModel(String? matchedModel) =>
      this(matchedModel: matchedModel);

  @override
  VehiclePickerModelResponse memberModels(List<String>? memberModels) =>
      this(memberModels: memberModels);

  @override
  VehiclePickerModelResponse name(String? name) => this(name: name);

  @override
  VehiclePickerModelResponse series(bool? series) => this(series: series);

  @override
  VehiclePickerModelResponse suggested(bool? suggested) =>
      this(suggested: suggested);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehiclePickerModelResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehiclePickerModelResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehiclePickerModelResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? matchedModel = const $CopyWithPlaceholder(),
    Object? memberModels = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? series = const $CopyWithPlaceholder(),
    Object? suggested = const $CopyWithPlaceholder(),
  }) {
    return VehiclePickerModelResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      matchedModel: matchedModel == const $CopyWithPlaceholder()
          ? _value.matchedModel
          // ignore: cast_nullable_to_non_nullable
          : matchedModel as String?,
      memberModels: memberModels == const $CopyWithPlaceholder()
          ? _value.memberModels
          // ignore: cast_nullable_to_non_nullable
          : memberModels as List<String>?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      series: series == const $CopyWithPlaceholder()
          ? _value.series
          // ignore: cast_nullable_to_non_nullable
          : series as bool?,
      suggested: suggested == const $CopyWithPlaceholder()
          ? _value.suggested
          // ignore: cast_nullable_to_non_nullable
          : suggested as bool?,
    );
  }
}

extension $VehiclePickerModelResponseCopyWith on VehiclePickerModelResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehiclePickerModelResponse.copyWith(...)` or like so:`instanceOfVehiclePickerModelResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehiclePickerModelResponseCWProxy get copyWith =>
      _$VehiclePickerModelResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehiclePickerModelResponse _$VehiclePickerModelResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehiclePickerModelResponse', json, ($checkedConvert) {
  final val = VehiclePickerModelResponse(
    id: $checkedConvert('id', (v) => v as String?),
    matchedModel: $checkedConvert('matchedModel', (v) => v as String?),
    memberModels: $checkedConvert(
      'memberModels',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    name: $checkedConvert('name', (v) => v as String?),
    series: $checkedConvert('series', (v) => v as bool?),
    suggested: $checkedConvert('suggested', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$VehiclePickerModelResponseToJson(
  VehiclePickerModelResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'matchedModel': ?instance.matchedModel,
  'memberModels': ?instance.memberModels,
  'name': ?instance.name,
  'series': ?instance.series,
  'suggested': ?instance.suggested,
};
