// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'confirm_upload_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ConfirmUploadRequestCWProxy {
  ConfirmUploadRequest mediaType(String mediaType);

  ConfirmUploadRequest publicUrl(String publicUrl);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ConfirmUploadRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ConfirmUploadRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ConfirmUploadRequest call({String mediaType, String publicUrl});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfConfirmUploadRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfConfirmUploadRequest.copyWith.fieldName(...)`
class _$ConfirmUploadRequestCWProxyImpl
    implements _$ConfirmUploadRequestCWProxy {
  const _$ConfirmUploadRequestCWProxyImpl(this._value);

  final ConfirmUploadRequest _value;

  @override
  ConfirmUploadRequest mediaType(String mediaType) =>
      this(mediaType: mediaType);

  @override
  ConfirmUploadRequest publicUrl(String publicUrl) =>
      this(publicUrl: publicUrl);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ConfirmUploadRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ConfirmUploadRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ConfirmUploadRequest call({
    Object? mediaType = const $CopyWithPlaceholder(),
    Object? publicUrl = const $CopyWithPlaceholder(),
  }) {
    return ConfirmUploadRequest(
      mediaType: mediaType == const $CopyWithPlaceholder()
          ? _value.mediaType
          // ignore: cast_nullable_to_non_nullable
          : mediaType as String,
      publicUrl: publicUrl == const $CopyWithPlaceholder()
          ? _value.publicUrl
          // ignore: cast_nullable_to_non_nullable
          : publicUrl as String,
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
    mediaType: $checkedConvert('mediaType', (v) => v as String),
    publicUrl: $checkedConvert('publicUrl', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ConfirmUploadRequestToJson(
  ConfirmUploadRequest instance,
) => <String, dynamic>{
  'mediaType': instance.mediaType,
  'publicUrl': instance.publicUrl,
};
