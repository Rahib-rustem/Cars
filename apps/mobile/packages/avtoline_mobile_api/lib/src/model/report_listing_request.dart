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
  ReportListingRequest({required this.message});

  @JsonKey(name: r'message', required: true, includeIfNull: false)
  final String message;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportListingRequest && other.message == message;

  @override
  int get hashCode => message.hashCode;

  factory ReportListingRequest.fromJson(Map<String, dynamic> json) =>
      _$ReportListingRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ReportListingRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
