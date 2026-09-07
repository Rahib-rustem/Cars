//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_notification_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileNotificationResponse {
  /// Returns a new [MobileNotificationResponse] instance.
  MobileNotificationResponse({
    this.category,

    this.createdAt,

    this.id,

    this.link,

    this.message,

    this.metadata,

    this.read,

    this.title,

    this.type,
  });

  @JsonKey(name: r'category', required: false, includeIfNull: false)
  final String? category;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'link', required: false, includeIfNull: false)
  final String? link;

  @JsonKey(name: r'message', required: false, includeIfNull: false)
  final String? message;

  @JsonKey(name: r'metadata', required: false, includeIfNull: false)
  final Map<String, Object>? metadata;

  @JsonKey(name: r'read', required: false, includeIfNull: false)
  final bool? read;

  @JsonKey(name: r'title', required: false, includeIfNull: false)
  final String? title;

  @JsonKey(name: r'type', required: false, includeIfNull: false)
  final String? type;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileNotificationResponse &&
          other.category == category &&
          other.createdAt == createdAt &&
          other.id == id &&
          other.link == link &&
          other.message == message &&
          other.metadata == metadata &&
          other.read == read &&
          other.title == title &&
          other.type == type;

  @override
  int get hashCode =>
      category.hashCode +
      createdAt.hashCode +
      id.hashCode +
      link.hashCode +
      message.hashCode +
      metadata.hashCode +
      read.hashCode +
      title.hashCode +
      type.hashCode;

  factory MobileNotificationResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileNotificationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileNotificationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
