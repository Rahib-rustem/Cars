//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_dashboard_listing_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileDashboardListingResponse {
  /// Returns a new [MobileDashboardListingResponse] instance.
  MobileDashboardListingResponse({
    this.id,

    this.make,

    this.mileage,

    this.mileageUnit,

    this.model,

    this.price,

    this.priceCurrency,

    this.primaryImageUrl,

    this.status,

    this.year,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'mileageUnit', required: false, includeIfNull: false)
  final MobileDashboardListingResponseMileageUnitEnum? mileageUnit;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final MobileDashboardListingResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'primaryImageUrl', required: false, includeIfNull: false)
  final String? primaryImageUrl;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final MobileDashboardListingResponseStatusEnum? status;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileDashboardListingResponse &&
          other.id == id &&
          other.make == make &&
          other.mileage == mileage &&
          other.mileageUnit == mileageUnit &&
          other.model == model &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.primaryImageUrl == primaryImageUrl &&
          other.status == status &&
          other.year == year;

  @override
  int get hashCode =>
      id.hashCode +
      make.hashCode +
      mileage.hashCode +
      mileageUnit.hashCode +
      model.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      primaryImageUrl.hashCode +
      status.hashCode +
      year.hashCode;

  factory MobileDashboardListingResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileDashboardListingResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileDashboardListingResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MobileDashboardListingResponseMileageUnitEnum {
  @JsonValue(r'km')
  km(r'km'),
  @JsonValue(r'mi')
  mi(r'mi');

  const MobileDashboardListingResponseMileageUnitEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum MobileDashboardListingResponsePriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const MobileDashboardListingResponsePriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum MobileDashboardListingResponseStatusEnum {
  @JsonValue(r'DRAFT')
  DRAFT(r'DRAFT'),
  @JsonValue(r'PENDING_REVIEW')
  PENDING_REVIEW(r'PENDING_REVIEW'),
  @JsonValue(r'ACTIVE')
  ACTIVE(r'ACTIVE'),
  @JsonValue(r'SOLD')
  SOLD(r'SOLD'),
  @JsonValue(r'REJECTED')
  REJECTED(r'REJECTED'),
  @JsonValue(r'ARCHIVED')
  ARCHIVED(r'ARCHIVED'),
  @JsonValue(r'EXPIRED')
  EXPIRED(r'EXPIRED');

  const MobileDashboardListingResponseStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
