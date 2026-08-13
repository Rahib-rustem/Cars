//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_unread_count_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileUnreadCountResponse {
  /// Returns a new [MobileUnreadCountResponse] instance.
  MobileUnreadCountResponse({this.count});

  @JsonKey(name: r'count', required: false, includeIfNull: false)
  final int? count;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileUnreadCountResponse && other.count == count;

  @override
  int get hashCode => count.hashCode;

  factory MobileUnreadCountResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileUnreadCountResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileUnreadCountResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
