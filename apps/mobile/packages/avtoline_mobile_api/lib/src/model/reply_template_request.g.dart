// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reply_template_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReplyTemplateRequestCWProxy {
  ReplyTemplateRequest body(String body);

  ReplyTemplateRequest sortOrder(int? sortOrder);

  ReplyTemplateRequest title(String title);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReplyTemplateRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReplyTemplateRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ReplyTemplateRequest call({String body, int? sortOrder, String title});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfReplyTemplateRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfReplyTemplateRequest.copyWith.fieldName(...)`
class _$ReplyTemplateRequestCWProxyImpl
    implements _$ReplyTemplateRequestCWProxy {
  const _$ReplyTemplateRequestCWProxyImpl(this._value);

  final ReplyTemplateRequest _value;

  @override
  ReplyTemplateRequest body(String body) => this(body: body);

  @override
  ReplyTemplateRequest sortOrder(int? sortOrder) => this(sortOrder: sortOrder);

  @override
  ReplyTemplateRequest title(String title) => this(title: title);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReplyTemplateRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReplyTemplateRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ReplyTemplateRequest call({
    Object? body = const $CopyWithPlaceholder(),
    Object? sortOrder = const $CopyWithPlaceholder(),
    Object? title = const $CopyWithPlaceholder(),
  }) {
    return ReplyTemplateRequest(
      body: body == const $CopyWithPlaceholder()
          ? _value.body
          // ignore: cast_nullable_to_non_nullable
          : body as String,
      sortOrder: sortOrder == const $CopyWithPlaceholder()
          ? _value.sortOrder
          // ignore: cast_nullable_to_non_nullable
          : sortOrder as int?,
      title: title == const $CopyWithPlaceholder()
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as String,
    );
  }
}

extension $ReplyTemplateRequestCopyWith on ReplyTemplateRequest {
  /// Returns a callable class that can be used as follows: `instanceOfReplyTemplateRequest.copyWith(...)` or like so:`instanceOfReplyTemplateRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReplyTemplateRequestCWProxy get copyWith =>
      _$ReplyTemplateRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReplyTemplateRequest _$ReplyTemplateRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReplyTemplateRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['body', 'title']);
  final val = ReplyTemplateRequest(
    body: $checkedConvert('body', (v) => v as String),
    sortOrder: $checkedConvert('sortOrder', (v) => (v as num?)?.toInt()),
    title: $checkedConvert('title', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ReplyTemplateRequestToJson(
  ReplyTemplateRequest instance,
) => <String, dynamic>{
  'body': instance.body,
  'sortOrder': ?instance.sortOrder,
  'title': instance.title,
};
