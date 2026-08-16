// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_notification_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileNotificationResponseCWProxy {
  MobileNotificationResponse id(String? id);

  MobileNotificationResponse type(String? type);

  MobileNotificationResponse category(String? category);

  MobileNotificationResponse title(String? title);

  MobileNotificationResponse message(String? message);

  MobileNotificationResponse link(String? link);

  MobileNotificationResponse metadata(Map<String, Object>? metadata);

  MobileNotificationResponse read(bool? read);

  MobileNotificationResponse createdAt(DateTime? createdAt);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileNotificationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileNotificationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileNotificationResponse call({
    String? id,
    String? type,
    String? category,
    String? title,
    String? message,
    String? link,
    Map<String, Object>? metadata,
    bool? read,
    DateTime? createdAt,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileNotificationResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileNotificationResponse.copyWith.fieldName(...)`
class _$MobileNotificationResponseCWProxyImpl
    implements _$MobileNotificationResponseCWProxy {
  const _$MobileNotificationResponseCWProxyImpl(this._value);

  final MobileNotificationResponse _value;

  @override
  MobileNotificationResponse id(String? id) => this(id: id);

  @override
  MobileNotificationResponse type(String? type) => this(type: type);

  @override
  MobileNotificationResponse category(String? category) =>
      this(category: category);

  @override
  MobileNotificationResponse title(String? title) => this(title: title);

  @override
  MobileNotificationResponse message(String? message) => this(message: message);

  @override
  MobileNotificationResponse link(String? link) => this(link: link);

  @override
  MobileNotificationResponse metadata(Map<String, Object>? metadata) =>
      this(metadata: metadata);

  @override
  MobileNotificationResponse read(bool? read) => this(read: read);

  @override
  MobileNotificationResponse createdAt(DateTime? createdAt) =>
      this(createdAt: createdAt);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileNotificationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileNotificationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileNotificationResponse call({
    Object? id = const $CopyWithPlaceholder(),
    Object? type = const $CopyWithPlaceholder(),
    Object? category = const $CopyWithPlaceholder(),
    Object? title = const $CopyWithPlaceholder(),
    Object? message = const $CopyWithPlaceholder(),
    Object? link = const $CopyWithPlaceholder(),
    Object? metadata = const $CopyWithPlaceholder(),
    Object? read = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
  }) {
    return MobileNotificationResponse(
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String?,
      type: type == const $CopyWithPlaceholder()
          ? _value.type
          // ignore: cast_nullable_to_non_nullable
          : type as String?,
      category: category == const $CopyWithPlaceholder()
          ? _value.category
          // ignore: cast_nullable_to_non_nullable
          : category as String?,
      title: title == const $CopyWithPlaceholder()
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as String?,
      message: message == const $CopyWithPlaceholder()
          ? _value.message
          // ignore: cast_nullable_to_non_nullable
          : message as String?,
      link: link == const $CopyWithPlaceholder()
          ? _value.link
          // ignore: cast_nullable_to_non_nullable
          : link as String?,
      metadata: metadata == const $CopyWithPlaceholder()
          ? _value.metadata
          // ignore: cast_nullable_to_non_nullable
          : metadata as Map<String, Object>?,
      read: read == const $CopyWithPlaceholder()
          ? _value.read
          // ignore: cast_nullable_to_non_nullable
          : read as bool?,
      createdAt: createdAt == const $CopyWithPlaceholder()
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime?,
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
    id: $checkedConvert('id', (v) => v as String?),
    type: $checkedConvert('type', (v) => v as String?),
    category: $checkedConvert('category', (v) => v as String?),
    title: $checkedConvert('title', (v) => v as String?),
    message: $checkedConvert('message', (v) => v as String?),
    link: $checkedConvert('link', (v) => v as String?),
    metadata: $checkedConvert(
      'metadata',
      (v) =>
          (v as Map<String, dynamic>?)?.map((k, e) => MapEntry(k, e as Object)),
    ),
    read: $checkedConvert('read', (v) => v as bool?),
    createdAt: $checkedConvert(
      'createdAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$MobileNotificationResponseToJson(
  MobileNotificationResponse instance,
) => <String, dynamic>{
  'id': ?instance.id,
  'type': ?instance.type,
  'category': ?instance.category,
  'title': ?instance.title,
  'message': ?instance.message,
  'link': ?instance.link,
  'metadata': ?instance.metadata,
  'read': ?instance.read,
  'createdAt': ?instance.createdAt?.toIso8601String(),
};
