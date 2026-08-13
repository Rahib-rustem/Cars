//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_web_socket_ticket_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileWebSocketTicketResponse {
  /// Returns a new [MobileWebSocketTicketResponse] instance.
  MobileWebSocketTicketResponse({this.ticket});

  @JsonKey(name: r'ticket', required: false, includeIfNull: false)
  final String? ticket;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileWebSocketTicketResponse && other.ticket == ticket;

  @override
  int get hashCode => ticket.hashCode;

  factory MobileWebSocketTicketResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileWebSocketTicketResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileWebSocketTicketResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
