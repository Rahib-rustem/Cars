//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'send_inquiry_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SendInquiryRequest {
  /// Returns a new [SendInquiryRequest] instance.
  SendInquiryRequest({required this.message});

  @JsonKey(name: r'message', required: true, includeIfNull: false)
  final String message;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SendInquiryRequest && other.message == message;

  @override
  int get hashCode => message.hashCode;

  factory SendInquiryRequest.fromJson(Map<String, dynamic> json) =>
      _$SendInquiryRequestFromJson(json);

  Map<String, dynamic> toJson() => _$SendInquiryRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
