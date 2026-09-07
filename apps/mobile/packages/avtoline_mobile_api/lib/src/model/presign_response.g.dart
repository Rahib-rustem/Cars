// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'presign_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PresignResponseCWProxy {
  PresignResponse height(int? height);

  PresignResponse publicUrl(String? publicUrl);

  PresignResponse uploadUrl(String? uploadUrl);

  PresignResponse width(int? width);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PresignResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PresignResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  PresignResponse call({
    int? height,
    String? publicUrl,
    String? uploadUrl,
    int? width,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPresignResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPresignResponse.copyWith.fieldName(...)`
class _$PresignResponseCWProxyImpl implements _$PresignResponseCWProxy {
  const _$PresignResponseCWProxyImpl(this._value);

  final PresignResponse _value;

  @override
  PresignResponse height(int? height) => this(height: height);

  @override
  PresignResponse publicUrl(String? publicUrl) => this(publicUrl: publicUrl);

  @override
  PresignResponse uploadUrl(String? uploadUrl) => this(uploadUrl: uploadUrl);

  @override
  PresignResponse width(int? width) => this(width: width);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PresignResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PresignResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  PresignResponse call({
    Object? height = const $CopyWithPlaceholder(),
    Object? publicUrl = const $CopyWithPlaceholder(),
    Object? uploadUrl = const $CopyWithPlaceholder(),
    Object? width = const $CopyWithPlaceholder(),
  }) {
    return PresignResponse(
      height: height == const $CopyWithPlaceholder()
          ? _value.height
          // ignore: cast_nullable_to_non_nullable
          : height as int?,
      publicUrl: publicUrl == const $CopyWithPlaceholder()
          ? _value.publicUrl
          // ignore: cast_nullable_to_non_nullable
          : publicUrl as String?,
      uploadUrl: uploadUrl == const $CopyWithPlaceholder()
          ? _value.uploadUrl
          // ignore: cast_nullable_to_non_nullable
          : uploadUrl as String?,
      width: width == const $CopyWithPlaceholder()
          ? _value.width
          // ignore: cast_nullable_to_non_nullable
          : width as int?,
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
        height: $checkedConvert('height', (v) => (v as num?)?.toInt()),
        publicUrl: $checkedConvert('publicUrl', (v) => v as String?),
        uploadUrl: $checkedConvert('uploadUrl', (v) => v as String?),
        width: $checkedConvert('width', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$PresignResponseToJson(PresignResponse instance) =>
    <String, dynamic>{
      'height': ?instance.height,
      'publicUrl': ?instance.publicUrl,
      'uploadUrl': ?instance.uploadUrl,
      'width': ?instance.width,
    };
