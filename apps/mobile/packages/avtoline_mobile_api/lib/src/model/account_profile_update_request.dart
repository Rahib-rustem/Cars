//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'account_profile_update_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AccountProfileUpdateRequest {
  /// Returns a new [AccountProfileUpdateRequest] instance.
  AccountProfileUpdateRequest({this.firstName, this.lastName, this.email});

  @JsonKey(name: r'firstName', required: false, includeIfNull: false)
  final String? firstName;

  @JsonKey(name: r'lastName', required: false, includeIfNull: false)
  final String? lastName;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AccountProfileUpdateRequest &&
          other.firstName == firstName &&
          other.lastName == lastName &&
          other.email == email;

  @override
  int get hashCode => firstName.hashCode + lastName.hashCode + email.hashCode;

  factory AccountProfileUpdateRequest.fromJson(Map<String, dynamic> json) =>
      _$AccountProfileUpdateRequestFromJson(json);

  Map<String, dynamic> toJson() => _$AccountProfileUpdateRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
