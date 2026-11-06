//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_dealer_inquiry_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateDealerInquiryRequest {
  /// Returns a new [UpdateDealerInquiryRequest] instance.
  UpdateDealerInquiryRequest({this.dealerNote, this.dealerStatus});

  @JsonKey(name: r'dealerNote', required: false, includeIfNull: false)
  final String? dealerNote;

  @JsonKey(name: r'dealerStatus', required: false, includeIfNull: false)
  final UpdateDealerInquiryRequestDealerStatusEnum? dealerStatus;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UpdateDealerInquiryRequest &&
          other.dealerNote == dealerNote &&
          other.dealerStatus == dealerStatus;

  @override
  int get hashCode => dealerNote.hashCode + dealerStatus.hashCode;

  factory UpdateDealerInquiryRequest.fromJson(Map<String, dynamic> json) =>
      _$UpdateDealerInquiryRequestFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateDealerInquiryRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum UpdateDealerInquiryRequestDealerStatusEnum {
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

  const UpdateDealerInquiryRequestDealerStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
