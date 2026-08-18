//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'account_summary_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AccountSummaryResponse {
  /// Returns a new [AccountSummaryResponse] instance.
  AccountSummaryResponse({
    this.userId,

    this.phone,

    this.email,

    this.emailVerified,

    this.firstName,

    this.lastName,

    this.role,

    this.activeListings,

    this.pendingListings,

    this.totalListings,

    this.canDeleteAccount,

    this.dealerId,

    this.companyName,

    this.businessType,

    this.dealerVerified,
  });

  @JsonKey(name: r'userId', required: false, includeIfNull: false)
  final int? userId;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'emailVerified', required: false, includeIfNull: false)
  final bool? emailVerified;

  @JsonKey(name: r'firstName', required: false, includeIfNull: false)
  final String? firstName;

  @JsonKey(name: r'lastName', required: false, includeIfNull: false)
  final String? lastName;

  @JsonKey(name: r'role', required: false, includeIfNull: false)
  final AccountSummaryResponseRoleEnum? role;

  @JsonKey(name: r'activeListings', required: false, includeIfNull: false)
  final int? activeListings;

  @JsonKey(name: r'pendingListings', required: false, includeIfNull: false)
  final int? pendingListings;

  @JsonKey(name: r'totalListings', required: false, includeIfNull: false)
  final int? totalListings;

  @JsonKey(name: r'canDeleteAccount', required: false, includeIfNull: false)
  final bool? canDeleteAccount;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final AccountSummaryResponseBusinessTypeEnum? businessType;

  @JsonKey(name: r'dealerVerified', required: false, includeIfNull: false)
  final bool? dealerVerified;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AccountSummaryResponse &&
          other.userId == userId &&
          other.phone == phone &&
          other.email == email &&
          other.emailVerified == emailVerified &&
          other.firstName == firstName &&
          other.lastName == lastName &&
          other.role == role &&
          other.activeListings == activeListings &&
          other.pendingListings == pendingListings &&
          other.totalListings == totalListings &&
          other.canDeleteAccount == canDeleteAccount &&
          other.dealerId == dealerId &&
          other.companyName == companyName &&
          other.businessType == businessType &&
          other.dealerVerified == dealerVerified;

  @override
  int get hashCode =>
      userId.hashCode +
      phone.hashCode +
      email.hashCode +
      emailVerified.hashCode +
      firstName.hashCode +
      lastName.hashCode +
      role.hashCode +
      activeListings.hashCode +
      pendingListings.hashCode +
      totalListings.hashCode +
      canDeleteAccount.hashCode +
      dealerId.hashCode +
      companyName.hashCode +
      businessType.hashCode +
      dealerVerified.hashCode;

  factory AccountSummaryResponse.fromJson(Map<String, dynamic> json) =>
      _$AccountSummaryResponseFromJson(json);

  Map<String, dynamic> toJson() => _$AccountSummaryResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum AccountSummaryResponseRoleEnum {
  @JsonValue(r'BUYER')
  BUYER(r'BUYER'),
  @JsonValue(r'DEALER')
  DEALER(r'DEALER'),
  @JsonValue(r'ADMIN')
  ADMIN(r'ADMIN');

  const AccountSummaryResponseRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum AccountSummaryResponseBusinessTypeEnum {
  @JsonValue(r'SHOWROOM')
  SHOWROOM(r'SHOWROOM'),
  @JsonValue(r'IMPORTER')
  IMPORTER(r'IMPORTER');

  const AccountSummaryResponseBusinessTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
