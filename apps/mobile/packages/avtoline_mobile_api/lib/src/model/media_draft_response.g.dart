// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'media_draft_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MediaDraftResponseCWProxy {
  MediaDraftResponse draftId(String? draftId);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MediaDraftResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MediaDraftResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MediaDraftResponse call({String? draftId});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMediaDraftResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMediaDraftResponse.copyWith.fieldName(...)`
class _$MediaDraftResponseCWProxyImpl implements _$MediaDraftResponseCWProxy {
  const _$MediaDraftResponseCWProxyImpl(this._value);

  final MediaDraftResponse _value;

  @override
  MediaDraftResponse draftId(String? draftId) => this(draftId: draftId);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MediaDraftResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MediaDraftResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MediaDraftResponse call({Object? draftId = const $CopyWithPlaceholder()}) {
    return MediaDraftResponse(
      draftId: draftId == const $CopyWithPlaceholder()
          ? _value.draftId
          // ignore: cast_nullable_to_non_nullable
          : draftId as String?,
    );
  }
}

extension $MediaDraftResponseCopyWith on MediaDraftResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMediaDraftResponse.copyWith(...)` or like so:`instanceOfMediaDraftResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MediaDraftResponseCWProxy get copyWith =>
      _$MediaDraftResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MediaDraftResponse _$MediaDraftResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MediaDraftResponse', json, ($checkedConvert) {
      final val = MediaDraftResponse(
        draftId: $checkedConvert('draftId', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$MediaDraftResponseToJson(MediaDraftResponse instance) =>
    <String, dynamic>{'draftId': ?instance.draftId};
