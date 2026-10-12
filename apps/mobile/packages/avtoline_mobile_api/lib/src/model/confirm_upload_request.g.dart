// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'confirm_upload_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ConfirmUploadRequestCWProxy {
  ConfirmUploadRequest draftId(String? draftId);

  ConfirmUploadRequest mediaType(String mediaType);

  ConfirmUploadRequest publicUrl(String publicUrl);

  ConfirmUploadRequest trimEndSeconds(double? trimEndSeconds);

  ConfirmUploadRequest trimStartSeconds(double? trimStartSeconds);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ConfirmUploadRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ConfirmUploadRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ConfirmUploadRequest call({
    String? draftId,
    String mediaType,
    String publicUrl,
    double? trimEndSeconds,
    double? trimStartSeconds,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfConfirmUploadRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfConfirmUploadRequest.copyWith.fieldName(...)`
class _$ConfirmUploadRequestCWProxyImpl
    implements _$ConfirmUploadRequestCWProxy {
  const _$ConfirmUploadRequestCWProxyImpl(this._value);

  final ConfirmUploadRequest _value;

  @override
  ConfirmUploadRequest draftId(String? draftId) => this(draftId: draftId);

  @override
  ConfirmUploadRequest mediaType(String mediaType) =>
      this(mediaType: mediaType);

  @override
  ConfirmUploadRequest publicUrl(String publicUrl) =>
      this(publicUrl: publicUrl);

  @override
  ConfirmUploadRequest trimEndSeconds(double? trimEndSeconds) =>
      this(trimEndSeconds: trimEndSeconds);

  @override
  ConfirmUploadRequest trimStartSeconds(double? trimStartSeconds) =>
      this(trimStartSeconds: trimStartSeconds);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ConfirmUploadRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ConfirmUploadRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ConfirmUploadRequest call({
    Object? draftId = const $CopyWithPlaceholder(),
    Object? mediaType = const $CopyWithPlaceholder(),
    Object? publicUrl = const $CopyWithPlaceholder(),
    Object? trimEndSeconds = const $CopyWithPlaceholder(),
    Object? trimStartSeconds = const $CopyWithPlaceholder(),
  }) {
    return ConfirmUploadRequest(
      draftId: draftId == const $CopyWithPlaceholder()
          ? _value.draftId
          // ignore: cast_nullable_to_non_nullable
          : draftId as String?,
      mediaType: mediaType == const $CopyWithPlaceholder()
          ? _value.mediaType
          // ignore: cast_nullable_to_non_nullable
          : mediaType as String,
      publicUrl: publicUrl == const $CopyWithPlaceholder()
          ? _value.publicUrl
          // ignore: cast_nullable_to_non_nullable
          : publicUrl as String,
      trimEndSeconds: trimEndSeconds == const $CopyWithPlaceholder()
          ? _value.trimEndSeconds
          // ignore: cast_nullable_to_non_nullable
          : trimEndSeconds as double?,
      trimStartSeconds: trimStartSeconds == const $CopyWithPlaceholder()
          ? _value.trimStartSeconds
          // ignore: cast_nullable_to_non_nullable
          : trimStartSeconds as double?,
    );
  }
}

extension $ConfirmUploadRequestCopyWith on ConfirmUploadRequest {
  /// Returns a callable class that can be used as follows: `instanceOfConfirmUploadRequest.copyWith(...)` or like so:`instanceOfConfirmUploadRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ConfirmUploadRequestCWProxy get copyWith =>
      _$ConfirmUploadRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConfirmUploadRequest _$ConfirmUploadRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ConfirmUploadRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['mediaType', 'publicUrl']);
  final val = ConfirmUploadRequest(
    draftId: $checkedConvert('draftId', (v) => v as String?),
    mediaType: $checkedConvert('mediaType', (v) => v as String),
    publicUrl: $checkedConvert('publicUrl', (v) => v as String),
    trimEndSeconds: $checkedConvert(
      'trimEndSeconds',
      (v) => (v as num?)?.toDouble(),
    ),
    trimStartSeconds: $checkedConvert(
      'trimStartSeconds',
      (v) => (v as num?)?.toDouble(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ConfirmUploadRequestToJson(
  ConfirmUploadRequest instance,
) => <String, dynamic>{
  'draftId': ?instance.draftId,
  'mediaType': instance.mediaType,
  'publicUrl': instance.publicUrl,
  'trimEndSeconds': ?instance.trimEndSeconds,
  'trimStartSeconds': ?instance.trimStartSeconds,
};
