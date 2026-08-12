// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'presign_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PresignResponseCWProxy {
  PresignResponse uploadUrl(String? uploadUrl);

  PresignResponse publicUrl(String? publicUrl);

  PresignResponse width(int? width);

  PresignResponse height(int? height);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PresignResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PresignResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  PresignResponse call({
    String? uploadUrl,
    String? publicUrl,
    int? width,
    int? height,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPresignResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPresignResponse.copyWith.fieldName(...)`
class _$PresignResponseCWProxyImpl implements _$PresignResponseCWProxy {
  const _$PresignResponseCWProxyImpl(this._value);

  final PresignResponse _value;

  @override
  PresignResponse uploadUrl(String? uploadUrl) => this(uploadUrl: uploadUrl);

  @override
  PresignResponse publicUrl(String? publicUrl) => this(publicUrl: publicUrl);

  @override
  PresignResponse width(int? width) => this(width: width);

  @override
  PresignResponse height(int? height) => this(height: height);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PresignResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PresignResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  PresignResponse call({
    Object? uploadUrl = const $CopyWithPlaceholder(),
    Object? publicUrl = const $CopyWithPlaceholder(),
    Object? width = const $CopyWithPlaceholder(),
    Object? height = const $CopyWithPlaceholder(),
  }) {
    return PresignResponse(
      uploadUrl: uploadUrl == const $CopyWithPlaceholder()
          ? _value.uploadUrl
          // ignore: cast_nullable_to_non_nullable
          : uploadUrl as String?,
      publicUrl: publicUrl == const $CopyWithPlaceholder()
          ? _value.publicUrl
          // ignore: cast_nullable_to_non_nullable
          : publicUrl as String?,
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

extension $PresignResponseCopyWith on PresignResponse {
  /// Returns a callable class that can be used as follows: `instanceOfPresignResponse.copyWith(...)` or like so:`instanceOfPresignResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PresignResponseCWProxy get copyWith => _$PresignResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PresignResponse _$PresignResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PresignResponse', json, ($checkedConvert) {
      final val = PresignResponse(
        uploadUrl: $checkedConvert('uploadUrl', (v) => v as String?),
        publicUrl: $checkedConvert('publicUrl', (v) => v as String?),
        width: $checkedConvert('width', (v) => (v as num?)?.toInt()),
        height: $checkedConvert('height', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$PresignResponseToJson(PresignResponse instance) =>
    <String, dynamic>{
      'uploadUrl': ?instance.uploadUrl,
      'publicUrl': ?instance.publicUrl,
      'width': ?instance.width,
      'height': ?instance.height,
    };
