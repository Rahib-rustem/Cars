// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'city_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$CityResponseCWProxy {
  CityResponse id(int? id);

  CityResponse name(String? name);

  CityResponse slug(String? slug);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CityResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CityResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  CityResponse call({int? id, String? name, String? slug});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfCityResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfCityResponse.copyWith.fieldName(...)`
class _$CityResponseCWProxyImpl implements _$CityResponseCWProxy {
  const _$CityResponseCWProxyImpl(this._value);

  final CityResponse _value;

  @override
  CityResponse id(int? id) => this(id: id);

  @override
  CityResponse name(String? name) => this(name: name);

  @override
  CityResponse slug(String? slug) => this(slug: slug);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CityResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CityResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  CityResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? slug = const $CopyWithPlaceholder(),
  }) {
    return CityResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      slug: slug == const $CopyWithPlaceholder()
          ? _value.slug
          // ignore: cast_nullable_to_non_nullable
          : slug as String?,
    );
  }
}

extension $CityResponseCopyWith on CityResponse {
  /// Returns a callable class that can be used as follows: `instanceOfCityResponse.copyWith(...)` or like so:`instanceOfCityResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$CityResponseCWProxy get copyWith => _$CityResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CityResponse _$CityResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CityResponse', json, ($checkedConvert) {
      final val = CityResponse(
        id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
        name: $checkedConvert('name', (v) => v as String?),
        slug: $checkedConvert('slug', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CityResponseToJson(CityResponse instance) =>
    <String, dynamic>{
      'id': ?instance.id,
      'name': ?instance.name,
      'slug': ?instance.slug,
    };
