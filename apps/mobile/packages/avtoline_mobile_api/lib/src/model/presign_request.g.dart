// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'presign_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PresignRequestCWProxy {
  PresignRequest filename(String filename);

  PresignRequest contentType(String contentType);

  PresignRequest mediaType(String mediaType);

  PresignRequest fileSize(int fileSize);

  PresignRequest uploadKey(String? uploadKey);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PresignRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PresignRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  PresignRequest call({
    String filename,
    String contentType,
    String mediaType,
    int fileSize,
    String? uploadKey,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPresignRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPresignRequest.copyWith.fieldName(...)`
class _$PresignRequestCWProxyImpl implements _$PresignRequestCWProxy {
  const _$PresignRequestCWProxyImpl(this._value);

  final PresignRequest _value;

  @override
  PresignRequest filename(String filename) => this(filename: filename);

  @override
  PresignRequest contentType(String contentType) =>
      this(contentType: contentType);

  @override
  PresignRequest mediaType(String mediaType) => this(mediaType: mediaType);

  @override
  PresignRequest fileSize(int fileSize) => this(fileSize: fileSize);

  @override
  PresignRequest uploadKey(String? uploadKey) => this(uploadKey: uploadKey);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PresignRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PresignRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  PresignRequest call({
    Object? filename = const $CopyWithPlaceholder(),
    Object? contentType = const $CopyWithPlaceholder(),
    Object? mediaType = const $CopyWithPlaceholder(),
    Object? fileSize = const $CopyWithPlaceholder(),
    Object? uploadKey = const $CopyWithPlaceholder(),
  }) {
    return PresignRequest(
      filename: filename == const $CopyWithPlaceholder()
          ? _value.filename
          // ignore: cast_nullable_to_non_nullable
          : filename as String,
      contentType: contentType == const $CopyWithPlaceholder()
          ? _value.contentType
          // ignore: cast_nullable_to_non_nullable
          : contentType as String,
      mediaType: mediaType == const $CopyWithPlaceholder()
          ? _value.mediaType
          // ignore: cast_nullable_to_non_nullable
          : mediaType as String,
      fileSize: fileSize == const $CopyWithPlaceholder()
          ? _value.fileSize
          // ignore: cast_nullable_to_non_nullable
          : fileSize as int,
      uploadKey: uploadKey == const $CopyWithPlaceholder()
          ? _value.uploadKey
          // ignore: cast_nullable_to_non_nullable
          : uploadKey as String?,
    );
  }
}

extension $PresignRequestCopyWith on PresignRequest {
  /// Returns a callable class that can be used as follows: `instanceOfPresignRequest.copyWith(...)` or like so:`instanceOfPresignRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PresignRequestCWProxy get copyWith => _$PresignRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PresignRequest _$PresignRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PresignRequest', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'filename',
          'contentType',
          'mediaType',
          'fileSize',
        ],
      );
      final val = PresignRequest(
        filename: $checkedConvert('filename', (v) => v as String),
        contentType: $checkedConvert('contentType', (v) => v as String),
        mediaType: $checkedConvert('mediaType', (v) => v as String),
        fileSize: $checkedConvert('fileSize', (v) => (v as num).toInt()),
        uploadKey: $checkedConvert('uploadKey', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$PresignRequestToJson(PresignRequest instance) =>
    <String, dynamic>{
      'filename': instance.filename,
      'contentType': instance.contentType,
      'mediaType': instance.mediaType,
      'fileSize': instance.fileSize,
      'uploadKey': ?instance.uploadKey,
    };
