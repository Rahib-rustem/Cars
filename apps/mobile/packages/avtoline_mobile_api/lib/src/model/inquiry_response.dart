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
    this.awaitingYourReply,

    this.canSend,

    this.carId,

    this.carImageUrl,

    this.carSlug,

    this.carTitle,

    this.contactEmail,

    this.contactName,

    this.contactPhone,

    this.createdAt,

    this.dealerNote,

    this.dealerStatus,

    this.id,

    this.lastMessageAt,

    this.message,

    this.messages,

    this.read,

    this.viewerRole,
  });

  @JsonKey(name: r'awaitingYourReply', required: false, includeIfNull: false)
  final bool? awaitingYourReply;

  @JsonKey(name: r'canSend', required: false, includeIfNull: false)
  final bool? canSend;

  @JsonKey(name: r'carId', required: false, includeIfNull: false)
  final int? carId;

  @JsonKey(name: r'carImageUrl', required: false, includeIfNull: false)
  final String? carImageUrl;

  @JsonKey(name: r'carSlug', required: false, includeIfNull: false)
  final String? carSlug;

  @JsonKey(name: r'carTitle', required: false, includeIfNull: false)
  final String? carTitle;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'contactName', required: false, includeIfNull: false)
  final String? contactName;

  @JsonKey(name: r'contactPhone', required: false, includeIfNull: false)
  final String? contactPhone;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'dealerNote', required: false, includeIfNull: false)
  final String? dealerNote;

  @JsonKey(name: r'dealerStatus', required: false, includeIfNull: false)
  final InquiryResponseDealerStatusEnum? dealerStatus;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'lastMessageAt', required: false, includeIfNull: false)
  final DateTime? lastMessageAt;

  @JsonKey(name: r'message', required: false, includeIfNull: false)
  final String? message;

  @JsonKey(name: r'messages', required: false, includeIfNull: false)
  final List<InquiryMessageResponse>? messages;

  @JsonKey(name: r'read', required: false, includeIfNull: false)
  final bool? read;

  @JsonKey(name: r'viewerRole', required: false, includeIfNull: false)
  final InquiryResponseViewerRoleEnum? viewerRole;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is InquiryResponse &&
          other.awaitingYourReply == awaitingYourReply &&
          other.canSend == canSend &&
          other.carId == carId &&
          other.carImageUrl == carImageUrl &&
          other.carSlug == carSlug &&
          other.carTitle == carTitle &&
          other.contactEmail == contactEmail &&
          other.contactName == contactName &&
          other.contactPhone == contactPhone &&
          other.createdAt == createdAt &&
          other.dealerNote == dealerNote &&
          other.dealerStatus == dealerStatus &&
          other.id == id &&
          other.lastMessageAt == lastMessageAt &&
          other.message == message &&
          other.messages == messages &&
          other.read == read &&
          other.viewerRole == viewerRole;

  @override
  int get hashCode =>
      awaitingYourReply.hashCode +
      canSend.hashCode +
      carId.hashCode +
      carImageUrl.hashCode +
      carSlug.hashCode +
      carTitle.hashCode +
      contactEmail.hashCode +
      contactName.hashCode +
      contactPhone.hashCode +
      createdAt.hashCode +
      dealerNote.hashCode +
      dealerStatus.hashCode +
      id.hashCode +
      lastMessageAt.hashCode +
      message.hashCode +
      messages.hashCode +
      read.hashCode +
      viewerRole.hashCode;

  factory InquiryResponse.fromJson(Map<String, dynamic> json) =>
      _$InquiryResponseFromJson(json);

  Map<String, dynamic> toJson() => _$InquiryResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum InquiryResponseDealerStatusEnum {
  @JsonValue(r'NEW')
  NEW(r'NEW'),
  @JsonValue(r'CONTACTED')
  CONTACTED(r'CONTACTED'),
  @JsonValue(r'NEGOTIATING')
  NEGOTIATING(r'NEGOTIATING'),
  @JsonValue(r'SOLD')
  SOLD(r'SOLD'),
  @JsonValue(r'CLOSED')
  CLOSED(r'CLOSED');

  const InquiryResponseDealerStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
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
