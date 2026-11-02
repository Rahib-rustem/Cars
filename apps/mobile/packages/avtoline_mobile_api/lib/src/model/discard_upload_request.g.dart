// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'discard_upload_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DiscardUploadRequestCWProxy {
  DiscardUploadRequest draftId(String? draftId);

  DiscardUploadRequest publicUrl(String publicUrl);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DiscardUploadRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DiscardUploadRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  DiscardUploadRequest call({String? draftId, String publicUrl});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDiscardUploadRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDiscardUploadRequest.copyWith.fieldName(...)`
class _$DiscardUploadRequestCWProxyImpl
    implements _$DiscardUploadRequestCWProxy {
  const _$DiscardUploadRequestCWProxyImpl(this._value);

  final DiscardUploadRequest _value;

  @override
  DiscardUploadRequest draftId(String? draftId) => this(draftId: draftId);

  @override
  DiscardUploadRequest publicUrl(String publicUrl) =>
      this(publicUrl: publicUrl);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DiscardUploadRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DiscardUploadRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  DiscardUploadRequest call({
    Object? draftId = const $CopyWithPlaceholder(),
    Object? publicUrl = const $CopyWithPlaceholder(),
  }) {
    return DiscardUploadRequest(
      draftId: draftId == const $CopyWithPlaceholder()
          ? _value.draftId
          // ignore: cast_nullable_to_non_nullable
          : draftId as String?,
      publicUrl: publicUrl == const $CopyWithPlaceholder()
          ? _value.publicUrl
          // ignore: cast_nullable_to_non_nullable
          : publicUrl as String,
    );
  }
}

extension $DiscardUploadRequestCopyWith on DiscardUploadRequest {
  /// Returns a callable class that can be used as follows: `instanceOfDiscardUploadRequest.copyWith(...)` or like so:`instanceOfDiscardUploadRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DiscardUploadRequestCWProxy get copyWith =>
      _$DiscardUploadRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DiscardUploadRequest _$DiscardUploadRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DiscardUploadRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['publicUrl']);
  final val = DiscardUploadRequest(
    draftId: $checkedConvert('draftId', (v) => v as String?),
    publicUrl: $checkedConvert('publicUrl', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$DiscardUploadRequestToJson(
  DiscardUploadRequest instance,
) => <String, dynamic>{
  'draftId': ?instance.draftId,
  'publicUrl': instance.publicUrl,
};
