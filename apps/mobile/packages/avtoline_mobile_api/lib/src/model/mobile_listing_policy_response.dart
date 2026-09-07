//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_listing_policy_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileListingPolicyResponse {
  /// Returns a new [MobileListingPolicyResponse] instance.
  MobileListingPolicyResponse({
    this.eligibleOrderMakes,

    this.listingCreationAllowed,

    this.orderListingRequired,

    this.orderListingsEnabled,

    this.orderMinimumImages,

    this.regularMinimumImages,

    this.sellerType,
  });

  @JsonKey(name: r'eligibleOrderMakes', required: false, includeIfNull: false)
  final List<String>? eligibleOrderMakes;

  @JsonKey(
    name: r'listingCreationAllowed',
    required: false,
    includeIfNull: false,
  )
  final bool? listingCreationAllowed;

  @JsonKey(name: r'orderListingRequired', required: false, includeIfNull: false)
  final bool? orderListingRequired;

  @JsonKey(name: r'orderListingsEnabled', required: false, includeIfNull: false)
  final bool? orderListingsEnabled;

  @JsonKey(name: r'orderMinimumImages', required: false, includeIfNull: false)
  final int? orderMinimumImages;

  @JsonKey(name: r'regularMinimumImages', required: false, includeIfNull: false)
  final int? regularMinimumImages;

  @JsonKey(name: r'sellerType', required: false, includeIfNull: false)
  final MobileListingPolicyResponseSellerTypeEnum? sellerType;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileListingPolicyResponse &&
          other.eligibleOrderMakes == eligibleOrderMakes &&
          other.listingCreationAllowed == listingCreationAllowed &&
          other.orderListingRequired == orderListingRequired &&
          other.orderListingsEnabled == orderListingsEnabled &&
          other.orderMinimumImages == orderMinimumImages &&
          other.regularMinimumImages == regularMinimumImages &&
          other.sellerType == sellerType;

  @override
  int get hashCode =>
      eligibleOrderMakes.hashCode +
      listingCreationAllowed.hashCode +
      orderListingRequired.hashCode +
      orderListingsEnabled.hashCode +
      orderMinimumImages.hashCode +
      regularMinimumImages.hashCode +
      sellerType.hashCode;

  factory MobileListingPolicyResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileListingPolicyResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileListingPolicyResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MobileListingPolicyResponseSellerTypeEnum {
  @JsonValue(r'PERSONAL')
  PERSONAL(r'PERSONAL'),
  @JsonValue(r'SHOWROOM')
  SHOWROOM(r'SHOWROOM');

  const MobileListingPolicyResponseSellerTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
