// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'image_dimension.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ImageDimensionCWProxy {
  ImageDimension url(String? url);

  ImageDimension width(int? width);

  ImageDimension height(int? height);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ImageDimension(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ImageDimension(...).copyWith(id: 12, name: "My name")
  /// ````
  ImageDimension call({String? url, int? width, int? height});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfImageDimension.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfImageDimension.copyWith.fieldName(...)`
class _$ImageDimensionCWProxyImpl implements _$ImageDimensionCWProxy {
  const _$ImageDimensionCWProxyImpl(this._value);

  final ImageDimension _value;

  @override
  ImageDimension url(String? url) => this(url: url);

  @override
  ImageDimension width(int? width) => this(width: width);

  @override
  ImageDimension height(int? height) => this(height: height);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ImageDimension(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ImageDimension(...).copyWith(id: 12, name: "My name")
  /// ````
  ImageDimension call({
    Object? url = const $CopyWithPlaceholder(),
    Object? width = const $CopyWithPlaceholder(),
    Object? height = const $CopyWithPlaceholder(),
  }) {
    return ImageDimension(
      url: url == const $CopyWithPlaceholder()
          ? _value.url
          // ignore: cast_nullable_to_non_nullable
          : url as String?,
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

extension $ImageDimensionCopyWith on ImageDimension {
  /// Returns a callable class that can be used as follows: `instanceOfImageDimension.copyWith(...)` or like so:`instanceOfImageDimension.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ImageDimensionCWProxy get copyWith => _$ImageDimensionCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ImageDimension _$ImageDimensionFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ImageDimension', json, ($checkedConvert) {
      final val = ImageDimension(
        url: $checkedConvert('url', (v) => v as String?),
        width: $checkedConvert('width', (v) => (v as num?)?.toInt()),
        height: $checkedConvert('height', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ImageDimensionToJson(ImageDimension instance) =>
    <String, dynamic>{
      'url': ?instance.url,
      'width': ?instance.width,
      'height': ?instance.height,
    };
