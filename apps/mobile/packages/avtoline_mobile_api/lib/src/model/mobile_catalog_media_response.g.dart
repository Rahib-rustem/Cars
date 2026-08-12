// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_catalog_media_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileCatalogMediaResponseCWProxy {
  MobileCatalogMediaResponse id(int? id);

  MobileCatalogMediaResponse url(String? url);

  MobileCatalogMediaResponse type(MobileCatalogMediaResponseTypeEnum? type);

  MobileCatalogMediaResponse primary(bool? primary);

  MobileCatalogMediaResponse displayOrder(int? displayOrder);

  MobileCatalogMediaResponse width(int? width);

  MobileCatalogMediaResponse height(int? height);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileCatalogMediaResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileCatalogMediaResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileCatalogMediaResponse call({
    int? id,
    String? url,
    MobileCatalogMediaResponseTypeEnum? type,
    bool? primary,
    int? displayOrder,
    int? width,
    int? height,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileCatalogMediaResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileCatalogMediaResponse.copyWith.fieldName(...)`
class _$MobileCatalogMediaResponseCWProxyImpl
    implements _$MobileCatalogMediaResponseCWProxy {
  const _$MobileCatalogMediaResponseCWProxyImpl(this._value);

  final MobileCatalogMediaResponse _value;

  @override
  MobileCatalogMediaResponse id(int? id) => this(id: id);

  @override
  MobileCatalogMediaResponse url(String? url) => this(url: url);

  @override
  MobileCatalogMediaResponse type(MobileCatalogMediaResponseTypeEnum? type) =>
      this(type: type);

  @override
  MobileCatalogMediaResponse primary(bool? primary) => this(primary: primary);

  @override
  MobileCatalogMediaResponse displayOrder(int? displayOrder) =>
      this(displayOrder: displayOrder);

  @override
  MobileCatalogMediaResponse width(int? width) => this(width: width);

  @override
  MobileCatalogMediaResponse height(int? height) => this(height: height);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileCatalogMediaResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileCatalogMediaResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileCatalogMediaResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? url = const $CopyWithPlaceholder(),
    Object? type = const $CopyWithPlaceholder(),
    Object? primary = const $CopyWithPlaceholder(),
    Object? displayOrder = const $CopyWithPlaceholder(),
    Object? width = const $CopyWithPlaceholder(),
    Object? height = const $CopyWithPlaceholder(),
  }) {
    return MobileCatalogMediaResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      url: url == const $CopyWithPlaceholder()
          ? _value.url
          // ignore: cast_nullable_to_non_nullable
          : url as String?,
      type: type == const $CopyWithPlaceholder()
          ? _value.type
          // ignore: cast_nullable_to_non_nullable
          : type as MobileCatalogMediaResponseTypeEnum?,
      primary: primary == const $CopyWithPlaceholder()
          ? _value.primary
          // ignore: cast_nullable_to_non_nullable
          : primary as bool?,
      displayOrder: displayOrder == const $CopyWithPlaceholder()
          ? _value.displayOrder
          // ignore: cast_nullable_to_non_nullable
          : displayOrder as int?,
      width: width == const $CopyWithPlaceholder()
          ? _value.width
          // ignore: cast_nullable_to_non_nullable
          : width as int?,
      height: height == const $CopyWithPlaceholder()
          ? _value.height
          // ignore: cast_nullable_to_non_nullable
          : height as int?,
    );
  }
}

extension $MobileCatalogMediaResponseCopyWith on MobileCatalogMediaResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileCatalogMediaResponse.copyWith(...)` or like so:`instanceOfMobileCatalogMediaResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileCatalogMediaResponseCWProxy get copyWith =>
      _$MobileCatalogMediaResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileCatalogMediaResponse _$MobileCatalogMediaResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileCatalogMediaResponse', json, ($checkedConvert) {
  final val = MobileCatalogMediaResponse(
    id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
    url: $checkedConvert('url', (v) => v as String?),
    type: $checkedConvert(
      'type',
      (v) =>
          $enumDecodeNullable(_$MobileCatalogMediaResponseTypeEnumEnumMap, v),
    ),
    primary: $checkedConvert('primary', (v) => v as bool?),
    displayOrder: $checkedConvert('displayOrder', (v) => (v as num?)?.toInt()),
    width: $checkedConvert('width', (v) => (v as num?)?.toInt()),
    height: $checkedConvert('height', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$MobileCatalogMediaResponseToJson(
  MobileCatalogMediaResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'url': ?instance.url,
  'type': ?_$MobileCatalogMediaResponseTypeEnumEnumMap[instance.type],
  'primary': ?instance.primary,
  'displayOrder': ?instance.displayOrder,
  'width': ?instance.width,
  'height': ?instance.height,
};

const _$MobileCatalogMediaResponseTypeEnumEnumMap = {
  MobileCatalogMediaResponseTypeEnum.IMAGE: 'IMAGE',
  MobileCatalogMediaResponseTypeEnum.VIDEO: 'VIDEO',
};
