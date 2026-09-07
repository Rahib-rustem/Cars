// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vehicle_makes_grouped_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$VehicleMakesGroupedResponseCWProxy {
  VehicleMakesGroupedResponse other(List<VehicleMakeResponse>? other);

  VehicleMakesGroupedResponse popular(List<VehicleMakeResponse>? popular);

  VehicleMakesGroupedResponse totalCount(int? totalCount);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleMakesGroupedResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleMakesGroupedResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleMakesGroupedResponse call({
    List<VehicleMakeResponse>? other,
    List<VehicleMakeResponse>? popular,
    int? totalCount,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfVehicleMakesGroupedResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfVehicleMakesGroupedResponse.copyWith.fieldName(...)`
class _$VehicleMakesGroupedResponseCWProxyImpl
    implements _$VehicleMakesGroupedResponseCWProxy {
  const _$VehicleMakesGroupedResponseCWProxyImpl(this._value);

  final VehicleMakesGroupedResponse _value;

  @override
  VehicleMakesGroupedResponse other(List<VehicleMakeResponse>? other) =>
      this(other: other);

  @override
  VehicleMakesGroupedResponse popular(List<VehicleMakeResponse>? popular) =>
      this(popular: popular);

  @override
  VehicleMakesGroupedResponse totalCount(int? totalCount) =>
      this(totalCount: totalCount);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `VehicleMakesGroupedResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// VehicleMakesGroupedResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  VehicleMakesGroupedResponse call({
    Object? other = const $CopyWithPlaceholder(),
    Object? popular = const $CopyWithPlaceholder(),
    Object? totalCount = const $CopyWithPlaceholder(),
  }) {
    return VehicleMakesGroupedResponse(
      other: other == const $CopyWithPlaceholder()
          ? _value.other
          // ignore: cast_nullable_to_non_nullable
          : other as List<VehicleMakeResponse>?,
      popular: popular == const $CopyWithPlaceholder()
          ? _value.popular
          // ignore: cast_nullable_to_non_nullable
          : popular as List<VehicleMakeResponse>?,
      totalCount: totalCount == const $CopyWithPlaceholder()
          ? _value.totalCount
          // ignore: cast_nullable_to_non_nullable
          : totalCount as int?,
    );
  }
}

extension $VehicleMakesGroupedResponseCopyWith on VehicleMakesGroupedResponse {
  /// Returns a callable class that can be used as follows: `instanceOfVehicleMakesGroupedResponse.copyWith(...)` or like so:`instanceOfVehicleMakesGroupedResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$VehicleMakesGroupedResponseCWProxy get copyWith =>
      _$VehicleMakesGroupedResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VehicleMakesGroupedResponse _$VehicleMakesGroupedResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VehicleMakesGroupedResponse', json, ($checkedConvert) {
  final val = VehicleMakesGroupedResponse(
    other: $checkedConvert(
      'other',
      (v) => (v as List<dynamic>?)
          ?.map((e) => VehicleMakeResponse.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    popular: $checkedConvert(
      'popular',
      (v) => (v as List<dynamic>?)
          ?.map((e) => VehicleMakeResponse.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    totalCount: $checkedConvert('totalCount', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$VehicleMakesGroupedResponseToJson(
  VehicleMakesGroupedResponse instance,
) => <String, dynamic>{
  'other': ?instance.other?.map((e) => e.toJson()).toList(),
  'popular': ?instance.popular?.map((e) => e.toJson()).toList(),
  'totalCount': ?instance.totalCount,
};
