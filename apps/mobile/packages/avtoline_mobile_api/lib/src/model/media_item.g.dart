// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'media_item.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MediaItemCWProxy {
  MediaItem displayOrder(int? displayOrder);

  MediaItem height(int? height);

  MediaItem id(int? id);

  MediaItem mediaType(MediaItemMediaTypeEnum? mediaType);

  MediaItem primary(bool? primary);

  MediaItem url(String? url);

  MediaItem width(int? width);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MediaItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MediaItem(...).copyWith(id: 12, name: "My name")
  /// ````
  MediaItem call({
    int? displayOrder,
    int? height,
    int? id,
    MediaItemMediaTypeEnum? mediaType,
    bool? primary,
    String? url,
    int? width,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMediaItem.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMediaItem.copyWith.fieldName(...)`
class _$MediaItemCWProxyImpl implements _$MediaItemCWProxy {
  const _$MediaItemCWProxyImpl(this._value);

  final MediaItem _value;

  @override
  MediaItem displayOrder(int? displayOrder) => this(displayOrder: displayOrder);

  @override
  MediaItem height(int? height) => this(height: height);

  @override
  MediaItem id(int? id) => this(id: id);

  @override
  MediaItem mediaType(MediaItemMediaTypeEnum? mediaType) =>
      this(mediaType: mediaType);

  @override
  MediaItem primary(bool? primary) => this(primary: primary);

  @override
  MediaItem url(String? url) => this(url: url);

  @override
  MediaItem width(int? width) => this(width: width);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MediaItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MediaItem(...).copyWith(id: 12, name: "My name")
  /// ````
  MediaItem call({
    Object? displayOrder = const $CopyWithPlaceholder(),
    Object? height = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? mediaType = const $CopyWithPlaceholder(),
    Object? primary = const $CopyWithPlaceholder(),
    Object? url = const $CopyWithPlaceholder(),
    Object? width = const $CopyWithPlaceholder(),
  }) {
    return MediaItem(
      displayOrder: displayOrder == const $CopyWithPlaceholder()
          ? _value.displayOrder
          // ignore: cast_nullable_to_non_nullable
          : displayOrder as int?,
      height: height == const $CopyWithPlaceholder()
          ? _value.height
          // ignore: cast_nullable_to_non_nullable
          : height as int?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      mediaType: mediaType == const $CopyWithPlaceholder()
          ? _value.mediaType
          // ignore: cast_nullable_to_non_nullable
          : mediaType as MediaItemMediaTypeEnum?,
      primary: primary == const $CopyWithPlaceholder()
          ? _value.primary
          // ignore: cast_nullable_to_non_nullable
          : primary as bool?,
      url: url == const $CopyWithPlaceholder()
          ? _value.url
          // ignore: cast_nullable_to_non_nullable
          : url as String?,
      width: width == const $CopyWithPlaceholder()
          ? _value.width
          // ignore: cast_nullable_to_non_nullable
          : width as int?,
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
        displayOrder: $checkedConvert(
          'displayOrder',
          (v) => (v as num?)?.toInt(),
        ),
        height: $checkedConvert('height', (v) => (v as num?)?.toInt()),
        id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
        mediaType: $checkedConvert(
          'mediaType',
          (v) => $enumDecodeNullable(_$MediaItemMediaTypeEnumEnumMap, v),
        ),
        primary: $checkedConvert('primary', (v) => v as bool?),
        url: $checkedConvert('url', (v) => v as String?),
        width: $checkedConvert('width', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$MediaItemToJson(MediaItem instance) => <String, dynamic>{
  'displayOrder': ?instance.displayOrder,
  'height': ?instance.height,
  'id': ?instance.id,
  'mediaType': ?_$MediaItemMediaTypeEnumEnumMap[instance.mediaType],
  'primary': ?instance.primary,
  'url': ?instance.url,
  'width': ?instance.width,
};

const _$MediaItemMediaTypeEnumEnumMap = {
  MediaItemMediaTypeEnum.IMAGE: 'IMAGE',
  MediaItemMediaTypeEnum.VIDEO: 'VIDEO',
};
