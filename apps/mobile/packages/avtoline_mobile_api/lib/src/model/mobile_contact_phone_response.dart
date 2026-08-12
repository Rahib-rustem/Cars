//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_contact_phone_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileContactPhoneResponse {
  /// Returns a new [MobileContactPhoneResponse] instance.
  MobileContactPhoneResponse({this.phone});

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileContactPhoneResponse && other.phone == phone;

  @override
  int get hashCode => phone.hashCode;

  factory MobileContactPhoneResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileContactPhoneResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileContactPhoneResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
