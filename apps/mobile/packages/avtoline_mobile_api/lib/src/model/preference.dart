//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'preference.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Preference {
  /// Returns a new [Preference] instance.
  Preference({this.category, this.enabled});

  @JsonKey(name: r'category', required: false, includeIfNull: false)
  final PreferenceCategoryEnum? category;

  @JsonKey(name: r'enabled', required: false, includeIfNull: false)
  final bool? enabled;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Preference &&
          other.category == category &&
          other.enabled == enabled;

  @override
  int get hashCode => category.hashCode + enabled.hashCode;

  factory Preference.fromJson(Map<String, dynamic> json) =>
      _$PreferenceFromJson(json);

  Map<String, dynamic> toJson() => _$PreferenceToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum PreferenceCategoryEnum {
  @JsonValue(r'CAR_APPROVED')
  CAR_APPROVED(r'CAR_APPROVED'),
  @JsonValue(r'CAR_REJECTED')
  CAR_REJECTED(r'CAR_REJECTED'),
  @JsonValue(r'CAR_SOLD')
  CAR_SOLD(r'CAR_SOLD'),
  @JsonValue(r'INQUIRY_RECEIVED')
  INQUIRY_RECEIVED(r'INQUIRY_RECEIVED'),
  @JsonValue(r'INQUIRY_REPLIED')
  INQUIRY_REPLIED(r'INQUIRY_REPLIED'),
  @JsonValue(r'DEALER_VERIFIED')
  DEALER_VERIFIED(r'DEALER_VERIFIED'),
  @JsonValue(r'DEALER_PROFILE_CHANGE_APPROVED')
  DEALER_PROFILE_CHANGE_APPROVED(r'DEALER_PROFILE_CHANGE_APPROVED'),
  @JsonValue(r'DEALER_VERIFICATION_REJECTED')
  DEALER_VERIFICATION_REJECTED(r'DEALER_VERIFICATION_REJECTED'),
  @JsonValue(r'DEALER_DISABLED')
  DEALER_DISABLED(r'DEALER_DISABLED'),
  @JsonValue(r'SYSTEM')
  SYSTEM(r'SYSTEM'),
  @JsonValue(r'MODERATION')
  MODERATION(r'MODERATION'),
  @JsonValue(r'LISTING_SUBMITTED')
  LISTING_SUBMITTED(r'LISTING_SUBMITTED'),
  @JsonValue(r'BUSINESS_APPROVED')
  BUSINESS_APPROVED(r'BUSINESS_APPROVED'),
  @JsonValue(r'BUSINESS_REJECTED')
  BUSINESS_REJECTED(r'BUSINESS_REJECTED'),
  @JsonValue(r'CUSTOMS_RATE_CHANGE')
  CUSTOMS_RATE_CHANGE(r'CUSTOMS_RATE_CHANGE'),
  @JsonValue(r'WEEKLY_REPORT')
  WEEKLY_REPORT(r'WEEKLY_REPORT'),
  @JsonValue(r'LISTING_DRAFT_EXPIRING')
  LISTING_DRAFT_EXPIRING(r'LISTING_DRAFT_EXPIRING'),
  @JsonValue(r'TEAM_INVITATION')
  TEAM_INVITATION(r'TEAM_INVITATION');

  const PreferenceCategoryEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
