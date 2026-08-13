//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/inquiry_message_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'inquiry_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class InquiryResponse {
  /// Returns a new [InquiryResponse] instance.
  InquiryResponse({
    this.id,

    this.message,

    this.contactName,

    this.contactEmail,

    this.contactPhone,

    this.read,

    this.canSend,

    this.awaitingYourReply,

    this.viewerRole,

    this.carId,

    this.carTitle,

    this.carSlug,

    this.carImageUrl,

    this.createdAt,

    this.lastMessageAt,

    this.messages,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'message', required: false, includeIfNull: false)
  final String? message;

  @JsonKey(name: r'contactName', required: false, includeIfNull: false)
  final String? contactName;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'contactPhone', required: false, includeIfNull: false)
  final String? contactPhone;

  @JsonKey(name: r'read', required: false, includeIfNull: false)
  final bool? read;

  @JsonKey(name: r'canSend', required: false, includeIfNull: false)
  final bool? canSend;

  @JsonKey(name: r'awaitingYourReply', required: false, includeIfNull: false)
  final bool? awaitingYourReply;

  @JsonKey(name: r'viewerRole', required: false, includeIfNull: false)
  final InquiryResponseViewerRoleEnum? viewerRole;

  @JsonKey(name: r'carId', required: false, includeIfNull: false)
  final int? carId;

  @JsonKey(name: r'carTitle', required: false, includeIfNull: false)
  final String? carTitle;

  @JsonKey(name: r'carSlug', required: false, includeIfNull: false)
  final String? carSlug;

  @JsonKey(name: r'carImageUrl', required: false, includeIfNull: false)
  final String? carImageUrl;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'lastMessageAt', required: false, includeIfNull: false)
  final DateTime? lastMessageAt;

  @JsonKey(name: r'messages', required: false, includeIfNull: false)
  final List<InquiryMessageResponse>? messages;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is InquiryResponse &&
          other.id == id &&
          other.message == message &&
          other.contactName == contactName &&
          other.contactEmail == contactEmail &&
          other.contactPhone == contactPhone &&
          other.read == read &&
          other.canSend == canSend &&
          other.awaitingYourReply == awaitingYourReply &&
          other.viewerRole == viewerRole &&
          other.carId == carId &&
          other.carTitle == carTitle &&
          other.carSlug == carSlug &&
          other.carImageUrl == carImageUrl &&
          other.createdAt == createdAt &&
          other.lastMessageAt == lastMessageAt &&
          other.messages == messages;

  @override
  int get hashCode =>
      id.hashCode +
      message.hashCode +
      contactName.hashCode +
      contactEmail.hashCode +
      contactPhone.hashCode +
      read.hashCode +
      canSend.hashCode +
      awaitingYourReply.hashCode +
      viewerRole.hashCode +
      carId.hashCode +
      carTitle.hashCode +
      carSlug.hashCode +
      carImageUrl.hashCode +
      createdAt.hashCode +
      lastMessageAt.hashCode +
      messages.hashCode;

  factory InquiryResponse.fromJson(Map<String, dynamic> json) =>
      _$InquiryResponseFromJson(json);

  Map<String, dynamic> toJson() => _$InquiryResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum InquiryResponseViewerRoleEnum {
  @JsonValue(r'BUYER')
  BUYER(r'BUYER'),
  @JsonValue(r'SELLER')
  SELLER(r'SELLER');

  const InquiryResponseViewerRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
