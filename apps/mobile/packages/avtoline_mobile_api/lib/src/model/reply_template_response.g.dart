// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reply_template_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReplyTemplateResponseCWProxy {
  ReplyTemplateResponse body(String? body);

  ReplyTemplateResponse id(int? id);

  ReplyTemplateResponse sortOrder(int? sortOrder);

  ReplyTemplateResponse title(String? title);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReplyTemplateResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReplyTemplateResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  ReplyTemplateResponse call({
    String? body,
    int? id,
    int? sortOrder,
    String? title,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfReplyTemplateResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfReplyTemplateResponse.copyWith.fieldName(...)`
class _$ReplyTemplateResponseCWProxyImpl
    implements _$ReplyTemplateResponseCWProxy {
  const _$ReplyTemplateResponseCWProxyImpl(this._value);

  final ReplyTemplateResponse _value;

  @override
  ReplyTemplateResponse body(String? body) => this(body: body);

  @override
  ReplyTemplateResponse id(int? id) => this(id: id);

  @override
  ReplyTemplateResponse sortOrder(int? sortOrder) => this(sortOrder: sortOrder);

  @override
  ReplyTemplateResponse title(String? title) => this(title: title);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReplyTemplateResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReplyTemplateResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  ReplyTemplateResponse call({
    Object? body = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? sortOrder = const $CopyWithPlaceholder(),
    Object? title = const $CopyWithPlaceholder(),
  }) {
    return ReplyTemplateResponse(
      body: body == const $CopyWithPlaceholder()
          ? _value.body
          // ignore: cast_nullable_to_non_nullable
          : body as String?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      sortOrder: sortOrder == const $CopyWithPlaceholder()
          ? _value.sortOrder
          // ignore: cast_nullable_to_non_nullable
          : sortOrder as int?,
      title: title == const $CopyWithPlaceholder()
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as String?,
    );
  }
}

extension $ReplyTemplateResponseCopyWith on ReplyTemplateResponse {
  /// Returns a callable class that can be used as follows: `instanceOfReplyTemplateResponse.copyWith(...)` or like so:`instanceOfReplyTemplateResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReplyTemplateResponseCWProxy get copyWith =>
      _$ReplyTemplateResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReplyTemplateResponse _$ReplyTemplateResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReplyTemplateResponse', json, ($checkedConvert) {
  final val = ReplyTemplateResponse(
    body: $checkedConvert('body', (v) => v as String?),
    id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
    sortOrder: $checkedConvert('sortOrder', (v) => (v as num?)?.toInt()),
    title: $checkedConvert('title', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ReplyTemplateResponseToJson(
  ReplyTemplateResponse instance,
) => <String, dynamic>{
  'body': ?instance.body,
  'id': ?instance.id,
  'sortOrder': ?instance.sortOrder,
  'title': ?instance.title,
};
