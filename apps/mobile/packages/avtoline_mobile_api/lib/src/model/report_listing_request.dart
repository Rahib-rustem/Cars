//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_listing_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportListingRequest {
  /// Returns a new [ReportListingRequest] instance.
  ReportListingRequest({this.message, required this.reason});

  @JsonKey(name: r'message', required: false, includeIfNull: false)
  final String? message;

  @JsonKey(name: r'reason', required: true, includeIfNull: false)
  final ReportListingRequestReasonEnum reason;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportListingRequest &&
          other.message == message &&
          other.reason == reason;

  @override
  int get hashCode => message.hashCode + reason.hashCode;

  factory ReportListingRequest.fromJson(Map<String, dynamic> json) =>
      _$ReportListingRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ReportListingRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum ReportListingRequestReasonEnum {
  @JsonValue(r'SPAM')
  SPAM(r'SPAM'),
  @JsonValue(r'MISLEADING_PRICE')
  MISLEADING_PRICE(r'MISLEADING_PRICE'),
  @JsonValue(r'ALREADY_SOLD')
  ALREADY_SOLD(r'ALREADY_SOLD'),
  @JsonValue(r'FRAUD')
  FRAUD(r'FRAUD'),
  @JsonValue(r'INAPPROPRIATE_CONTENT')
  INAPPROPRIATE_CONTENT(r'INAPPROPRIATE_CONTENT'),
  @JsonValue(r'DUPLICATE_LISTING')
  DUPLICATE_LISTING(r'DUPLICATE_LISTING'),
  @JsonValue(r'WRONG_CATEGORY')
  WRONG_CATEGORY(r'WRONG_CATEGORY'),
  @JsonValue(r'OTHER')
  OTHER(r'OTHER');

  const ReportListingRequestReasonEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
