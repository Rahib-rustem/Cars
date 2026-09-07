// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_notification_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileNotificationResponseCWProxy {
  MobileNotificationResponse category(String? category);

  MobileNotificationResponse createdAt(DateTime? createdAt);

  MobileNotificationResponse id(String? id);

  MobileNotificationResponse link(String? link);

  MobileNotificationResponse message(String? message);

  MobileNotificationResponse metadata(Map<String, Object>? metadata);

  MobileNotificationResponse read(bool? read);

  MobileNotificationResponse title(String? title);

  MobileNotificationResponse type(String? type);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileNotificationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileNotificationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileNotificationResponse call({
    String? category,
    DateTime? createdAt,
    String? id,
    String? link,
    String? message,
    Map<String, Object>? metadata,
    bool? read,
    String? title,
    String? type,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileNotificationResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileNotificationResponse.copyWith.fieldName(...)`
class _$MobileNotificationResponseCWProxyImpl
    implements _$MobileNotificationResponseCWProxy {
  const _$MobileNotificationResponseCWProxyImpl(this._value);

  final MobileNotificationResponse _value;

  @override
  MobileNotificationResponse category(String? category) =>
      this(category: category);

  @override
  MobileNotificationResponse createdAt(DateTime? createdAt) =>
      this(createdAt: createdAt);

  @override
  MobileNotificationResponse id(String? id) => this(id: id);

  @override
  MobileNotificationResponse link(String? link) => this(link: link);

  @override
  MobileNotificationResponse message(String? message) => this(message: message);

  @override
  MobileNotificationResponse metadata(Map<String, Object>? metadata) =>
      this(metadata: metadata);

  @override
  MobileNotificationResponse read(bool? read) => this(read: read);

  @override
  MobileNotificationResponse title(String? title) => this(title: title);

  @override
  MobileNotificationResponse type(String? type) => this(type: type);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileNotificationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileNotificationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileNotificationResponse call({
    Object? category = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? link = const $CopyWithPlaceholder(),
    Object? message = const $CopyWithPlaceholder(),
    Object? metadata = const $CopyWithPlaceholder(),
    Object? read = const $CopyWithPlaceholder(),
    Object? title = const $CopyWithPlaceholder(),
    Object? type = const $CopyWithPlaceholder(),
  }) {
    return MobileNotificationResponse(
      category: category == const $CopyWithPlaceholder()
          ? _value.category
          // ignore: cast_nullable_to_non_nullable
          : category as String?,
      createdAt: createdAt == const $CopyWithPlaceholder()
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      link: link == const $CopyWithPlaceholder()
          ? _value.link
          // ignore: cast_nullable_to_non_nullable
          : link as String?,
      message: message == const $CopyWithPlaceholder()
          ? _value.message
          // ignore: cast_nullable_to_non_nullable
          : message as String?,
      metadata: metadata == const $CopyWithPlaceholder()
          ? _value.metadata
          // ignore: cast_nullable_to_non_nullable
          : metadata as Map<String, Object>?,
      read: read == const $CopyWithPlaceholder()
          ? _value.read
          // ignore: cast_nullable_to_non_nullable
          : read as bool?,
      title: title == const $CopyWithPlaceholder()
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as String?,
      type: type == const $CopyWithPlaceholder()
          ? _value.type
          // ignore: cast_nullable_to_non_nullable
          : type as String?,
    );
  }
}

extension $MobileNotificationResponseCopyWith on MobileNotificationResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileNotificationResponse.copyWith(...)` or like so:`instanceOfMobileNotificationResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileNotificationResponseCWProxy get copyWith =>
      _$MobileNotificationResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileNotificationResponse _$MobileNotificationResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileNotificationResponse', json, ($checkedConvert) {
  final val = MobileNotificationResponse(
    category: $checkedConvert('category', (v) => v as String?),
    createdAt: $checkedConvert(
      'createdAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    id: $checkedConvert('id', (v) => v as String?),
    link: $checkedConvert('link', (v) => v as String?),
    message: $checkedConvert('message', (v) => v as String?),
    metadata: $checkedConvert(
      'metadata',
      (v) =>
          (v as Map<String, dynamic>?)?.map((k, e) => MapEntry(k, e as Object)),
    ),
    read: $checkedConvert('read', (v) => v as bool?),
    title: $checkedConvert('title', (v) => v as String?),
    type: $checkedConvert('type', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MobileNotificationResponseToJson(
  MobileNotificationResponse instance,
) => <String, dynamic>{
  'category': ?instance.category,
  'createdAt': ?instance.createdAt?.toIso8601String(),
  'id': ?instance.id,
  'link': ?instance.link,
  'message': ?instance.message,
  'metadata': ?instance.metadata,
  'read': ?instance.read,
  'title': ?instance.title,
  'type': ?instance.type,
};
