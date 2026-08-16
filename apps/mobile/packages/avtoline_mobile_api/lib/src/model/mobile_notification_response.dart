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
    this.id,

    this.type,

    this.category,

    this.title,

    this.message,

    this.link,

    this.metadata,

    this.read,

    this.createdAt,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'type', required: false, includeIfNull: false)
  final String? type;

  @JsonKey(name: r'category', required: false, includeIfNull: false)
  final String? category;

  @JsonKey(name: r'title', required: false, includeIfNull: false)
  final String? title;

  @JsonKey(name: r'message', required: false, includeIfNull: false)
  final String? message;

  @JsonKey(name: r'link', required: false, includeIfNull: false)
  final String? link;

  @JsonKey(name: r'metadata', required: false, includeIfNull: false)
  final Map<String, Object>? metadata;

  @JsonKey(name: r'read', required: false, includeIfNull: false)
  final bool? read;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileNotificationResponse &&
          other.id == id &&
          other.type == type &&
          other.category == category &&
          other.title == title &&
          other.message == message &&
          other.link == link &&
          other.metadata == metadata &&
          other.read == read &&
          other.createdAt == createdAt;

  @override
  int get hashCode =>
      id.hashCode +
      type.hashCode +
      category.hashCode +
      title.hashCode +
      message.hashCode +
      link.hashCode +
      metadata.hashCode +
      read.hashCode +
      createdAt.hashCode;

  factory MobileNotificationResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileNotificationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileNotificationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
