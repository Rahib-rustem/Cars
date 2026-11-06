//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_notification_preference_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateNotificationPreferenceRequest {
  /// Returns a new [UpdateNotificationPreferenceRequest] instance.
  UpdateNotificationPreferenceRequest({required this.enabled});

  @JsonKey(name: r'enabled', required: true, includeIfNull: false)
  final bool enabled;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UpdateNotificationPreferenceRequest && other.enabled == enabled;

  @override
  int get hashCode => enabled.hashCode;

  factory UpdateNotificationPreferenceRequest.fromJson(
    Map<String, dynamic> json,
  ) => _$UpdateNotificationPreferenceRequestFromJson(json);

  Map<String, dynamic> toJson() =>
      _$UpdateNotificationPreferenceRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
