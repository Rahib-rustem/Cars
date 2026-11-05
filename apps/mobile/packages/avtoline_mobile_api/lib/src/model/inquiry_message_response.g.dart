// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'inquiry_message_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$InquiryMessageResponseCWProxy {
  InquiryMessageResponse body(String? body);

  InquiryMessageResponse createdAt(DateTime? createdAt);

  InquiryMessageResponse id(int? id);

  InquiryMessageResponse sender(InquiryMessageResponseSenderEnum? sender);

  InquiryMessageResponse sentByName(String? sentByName);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `InquiryMessageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// InquiryMessageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  InquiryMessageResponse call({
    String? body,
    DateTime? createdAt,
    int? id,
    InquiryMessageResponseSenderEnum? sender,
    String? sentByName,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfInquiryMessageResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfInquiryMessageResponse.copyWith.fieldName(...)`
class _$InquiryMessageResponseCWProxyImpl
    implements _$InquiryMessageResponseCWProxy {
  const _$InquiryMessageResponseCWProxyImpl(this._value);

  final InquiryMessageResponse _value;

  @override
  InquiryMessageResponse body(String? body) => this(body: body);

  @override
  InquiryMessageResponse createdAt(DateTime? createdAt) =>
      this(createdAt: createdAt);

  @override
  InquiryMessageResponse id(int? id) => this(id: id);

  @override
  InquiryMessageResponse sender(InquiryMessageResponseSenderEnum? sender) =>
      this(sender: sender);

  @override
  InquiryMessageResponse sentByName(String? sentByName) =>
      this(sentByName: sentByName);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `InquiryMessageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// InquiryMessageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  InquiryMessageResponse call({
    Object? body = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? sender = const $CopyWithPlaceholder(),
    Object? sentByName = const $CopyWithPlaceholder(),
  }) {
    return InquiryMessageResponse(
      body: body == const $CopyWithPlaceholder()
          ? _value.body
          // ignore: cast_nullable_to_non_nullable
          : body as String?,
      createdAt: createdAt == const $CopyWithPlaceholder()
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      sender: sender == const $CopyWithPlaceholder()
          ? _value.sender
          // ignore: cast_nullable_to_non_nullable
          : sender as InquiryMessageResponseSenderEnum?,
      sentByName: sentByName == const $CopyWithPlaceholder()
          ? _value.sentByName
          // ignore: cast_nullable_to_non_nullable
          : sentByName as String?,
    );
  }
}

extension $InquiryMessageResponseCopyWith on InquiryMessageResponse {
  /// Returns a callable class that can be used as follows: `instanceOfInquiryMessageResponse.copyWith(...)` or like so:`instanceOfInquiryMessageResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$InquiryMessageResponseCWProxy get copyWith =>
      _$InquiryMessageResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

InquiryMessageResponse _$InquiryMessageResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('InquiryMessageResponse', json, ($checkedConvert) {
  final val = InquiryMessageResponse(
    body: $checkedConvert('body', (v) => v as String?),
    createdAt: $checkedConvert(
      'createdAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
    sender: $checkedConvert(
      'sender',
      (v) => $enumDecodeNullable(_$InquiryMessageResponseSenderEnumEnumMap, v),
    ),
    sentByName: $checkedConvert('sentByName', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$InquiryMessageResponseToJson(
  InquiryMessageResponse instance,
) => <String, dynamic>{
  'body': ?instance.body,
  'createdAt': ?instance.createdAt?.toIso8601String(),
  'id': ?instance.id,
  'sender': ?_$InquiryMessageResponseSenderEnumEnumMap[instance.sender],
  'sentByName': ?instance.sentByName,
};

const _$InquiryMessageResponseSenderEnumEnumMap = {
  InquiryMessageResponseSenderEnum.BUYER: 'BUYER',
  InquiryMessageResponseSenderEnum.SELLER: 'SELLER',
};
