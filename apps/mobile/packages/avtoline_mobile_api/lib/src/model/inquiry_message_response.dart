//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'inquiry_message_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class InquiryMessageResponse {
  /// Returns a new [InquiryMessageResponse] instance.
  InquiryMessageResponse({
    this.body,

    this.createdAt,

    this.id,

    this.sender,

    this.sentByName,
  });

  @JsonKey(name: r'body', required: false, includeIfNull: false)
  final String? body;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'sender', required: false, includeIfNull: false)
  final InquiryMessageResponseSenderEnum? sender;

  @JsonKey(name: r'sentByName', required: false, includeIfNull: false)
  final String? sentByName;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is InquiryMessageResponse &&
          other.body == body &&
          other.createdAt == createdAt &&
          other.id == id &&
          other.sender == sender &&
          other.sentByName == sentByName;

  @override
  int get hashCode =>
      body.hashCode +
      createdAt.hashCode +
      id.hashCode +
      sender.hashCode +
      sentByName.hashCode;

  factory InquiryMessageResponse.fromJson(Map<String, dynamic> json) =>
      _$InquiryMessageResponseFromJson(json);

  Map<String, dynamic> toJson() => _$InquiryMessageResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum InquiryMessageResponseSenderEnum {
  @JsonValue(r'BUYER')
  BUYER(r'BUYER'),
  @JsonValue(r'SELLER')
  SELLER(r'SELLER');

  const InquiryMessageResponseSenderEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
