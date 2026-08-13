// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'media_item.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MediaItemCWProxy {
  MediaItem id(int? id);

  MediaItem url(String? url);

  MediaItem mediaType(MediaItemMediaTypeEnum? mediaType);

  MediaItem displayOrder(int? displayOrder);

  MediaItem width(int? width);

  MediaItem height(int? height);

  MediaItem primary(bool? primary);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MediaItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MediaItem(...).copyWith(id: 12, name: "My name")
  /// ````
  MediaItem call({
    int? id,
    String? url,
    MediaItemMediaTypeEnum? mediaType,
    int? displayOrder,
    int? width,
    int? height,
    bool? primary,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMediaItem.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMediaItem.copyWith.fieldName(...)`
class _$MediaItemCWProxyImpl implements _$MediaItemCWProxy {
  const _$MediaItemCWProxyImpl(this._value);

  final MediaItem _value;

  @override
  MediaItem id(int? id) => this(id: id);

  @override
  MediaItem url(String? url) => this(url: url);

  @override
  MediaItem mediaType(MediaItemMediaTypeEnum? mediaType) =>
      this(mediaType: mediaType);

  @override
  MediaItem displayOrder(int? displayOrder) => this(displayOrder: displayOrder);

  @override
  MediaItem width(int? width) => this(width: width);

  @override
  MediaItem height(int? height) => this(height: height);

  @override
  MediaItem primary(bool? primary) => this(primary: primary);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MediaItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MediaItem(...).copyWith(id: 12, name: "My name")
  /// ````
  MediaItem call({
    Object? id = const $CopyWithPlaceholder(),
    Object? url = const $CopyWithPlaceholder(),
    Object? mediaType = const $CopyWithPlaceholder(),
    Object? displayOrder = const $CopyWithPlaceholder(),
    Object? width = const $CopyWithPlaceholder(),
    Object? height = const $CopyWithPlaceholder(),
    Object? primary = const $CopyWithPlaceholder(),
  }) {
    return MediaItem(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      url: url == const $CopyWithPlaceholder()
          ? _value.url
          // ignore: cast_nullable_to_non_nullable
          : url as String?,
      mediaType: mediaType == const $CopyWithPlaceholder()
          ? _value.mediaType
          // ignore: cast_nullable_to_non_nullable
          : mediaType as MediaItemMediaTypeEnum?,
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
      primary: primary == const $CopyWithPlaceholder()
          ? _value.primary
          // ignore: cast_nullable_to_non_nullable
          : primary as bool?,
    );
  }
}

extension $MediaItemCopyWith on MediaItem {
  /// Returns a callable class that can be used as follows: `instanceOfMediaItem.copyWith(...)` or like so:`instanceOfMediaItem.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MediaItemCWProxy get copyWith => _$MediaItemCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MediaItem _$MediaItemFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MediaItem', json, ($checkedConvert) {
      final val = MediaItem(
        id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
        url: $checkedConvert('url', (v) => v as String?),
        mediaType: $checkedConvert(
          'mediaType',
          (v) => $enumDecodeNullable(_$MediaItemMediaTypeEnumEnumMap, v),
        ),
        displayOrder: $checkedConvert(
          'displayOrder',
          (v) => (v as num?)?.toInt(),
        ),
        width: $checkedConvert('width', (v) => (v as num?)?.toInt()),
        height: $checkedConvert('height', (v) => (v as num?)?.toInt()),
        primary: $checkedConvert('primary', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$MediaItemToJson(MediaItem instance) => <String, dynamic>{
  'id': ?instance.id,
  'url': ?instance.url,
  'mediaType': ?_$MediaItemMediaTypeEnumEnumMap[instance.mediaType],
  'displayOrder': ?instance.displayOrder,
  'width': ?instance.width,
  'height': ?instance.height,
  'primary': ?instance.primary,
};

const _$MediaItemMediaTypeEnumEnumMap = {
  MediaItemMediaTypeEnum.IMAGE: 'IMAGE',
  MediaItemMediaTypeEnum.VIDEO: 'VIDEO',
};
