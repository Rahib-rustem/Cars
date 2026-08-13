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
    this.sellerType,

    this.listingCreationAllowed,

    this.orderListingsEnabled,

    this.orderListingRequired,

    this.regularMinimumImages,

    this.orderMinimumImages,

    this.eligibleOrderMakes,
  });

  @JsonKey(name: r'sellerType', required: false, includeIfNull: false)
  final MobileListingPolicyResponseSellerTypeEnum? sellerType;

  @JsonKey(
    name: r'listingCreationAllowed',
    required: false,
    includeIfNull: false,
  )
  final bool? listingCreationAllowed;

  @JsonKey(name: r'orderListingsEnabled', required: false, includeIfNull: false)
  final bool? orderListingsEnabled;

  @JsonKey(name: r'orderListingRequired', required: false, includeIfNull: false)
  final bool? orderListingRequired;

  @JsonKey(name: r'regularMinimumImages', required: false, includeIfNull: false)
  final int? regularMinimumImages;

  @JsonKey(name: r'orderMinimumImages', required: false, includeIfNull: false)
  final int? orderMinimumImages;

  @JsonKey(name: r'eligibleOrderMakes', required: false, includeIfNull: false)
  final List<String>? eligibleOrderMakes;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileListingPolicyResponse &&
          other.sellerType == sellerType &&
          other.listingCreationAllowed == listingCreationAllowed &&
          other.orderListingsEnabled == orderListingsEnabled &&
          other.orderListingRequired == orderListingRequired &&
          other.regularMinimumImages == regularMinimumImages &&
          other.orderMinimumImages == orderMinimumImages &&
          other.eligibleOrderMakes == eligibleOrderMakes;

  @override
  int get hashCode =>
      sellerType.hashCode +
      listingCreationAllowed.hashCode +
      orderListingsEnabled.hashCode +
      orderListingRequired.hashCode +
      regularMinimumImages.hashCode +
      orderMinimumImages.hashCode +
      eligibleOrderMakes.hashCode;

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
  SHOWROOM(r'SHOWROOM'),
  @JsonValue(r'IMPORTER')
  IMPORTER(r'IMPORTER');

  const MobileListingPolicyResponseSellerTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
