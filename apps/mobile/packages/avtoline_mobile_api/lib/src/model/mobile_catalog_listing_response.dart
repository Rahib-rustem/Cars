//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_catalog_listing_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileCatalogListingResponse {
  /// Returns a new [MobileCatalogListingResponse] instance.
  MobileCatalogListingResponse({
    this.availableByOrder,

    this.barterPossible,

    this.createdAt,

    this.creditAvailable,

    this.customsDutyEstimate,

    this.customsIncluded,

    this.dealerName,

    this.dealerVerified,

    this.description,

    this.forParts,

    this.fuelType,

    this.hasShowroom,

    this.id,

    this.isOfficial,

    this.location,

    this.make,

    this.mileage,

    this.model,

    this.price,

    this.priceCurrency,

    this.primaryImageUrl,

    this.slug,

    this.status,

    this.transmission,

    this.vinVerified,

    this.year,
  });

  @JsonKey(name: r'availableByOrder', required: false, includeIfNull: false)
  final bool? availableByOrder;

  @JsonKey(name: r'barterPossible', required: false, includeIfNull: false)
  final bool? barterPossible;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'creditAvailable', required: false, includeIfNull: false)
  final bool? creditAvailable;

  @JsonKey(name: r'customsDutyEstimate', required: false, includeIfNull: false)
  final num? customsDutyEstimate;

  @JsonKey(name: r'customsIncluded', required: false, includeIfNull: false)
  final bool? customsIncluded;

  @JsonKey(name: r'dealerName', required: false, includeIfNull: false)
  final String? dealerName;

  @JsonKey(name: r'dealerVerified', required: false, includeIfNull: false)
  final bool? dealerVerified;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'forParts', required: false, includeIfNull: false)
  final bool? forParts;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'hasShowroom', required: false, includeIfNull: false)
  final bool? hasShowroom;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'isOfficial', required: false, includeIfNull: false)
  final bool? isOfficial;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final MobileCatalogListingResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'primaryImageUrl', required: false, includeIfNull: false)
  final String? primaryImageUrl;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final String? status;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @JsonKey(name: r'vinVerified', required: false, includeIfNull: false)
  final bool? vinVerified;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogListingResponse &&
          other.availableByOrder == availableByOrder &&
          other.barterPossible == barterPossible &&
          other.createdAt == createdAt &&
          other.creditAvailable == creditAvailable &&
          other.customsDutyEstimate == customsDutyEstimate &&
          other.customsIncluded == customsIncluded &&
          other.dealerName == dealerName &&
          other.dealerVerified == dealerVerified &&
          other.description == description &&
          other.forParts == forParts &&
          other.fuelType == fuelType &&
          other.hasShowroom == hasShowroom &&
          other.id == id &&
          other.isOfficial == isOfficial &&
          other.location == location &&
          other.make == make &&
          other.mileage == mileage &&
          other.model == model &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.primaryImageUrl == primaryImageUrl &&
          other.slug == slug &&
          other.status == status &&
          other.transmission == transmission &&
          other.vinVerified == vinVerified &&
          other.year == year;

  @override
  int get hashCode =>
      availableByOrder.hashCode +
      barterPossible.hashCode +
      createdAt.hashCode +
      creditAvailable.hashCode +
      customsDutyEstimate.hashCode +
      customsIncluded.hashCode +
      dealerName.hashCode +
      dealerVerified.hashCode +
      description.hashCode +
      forParts.hashCode +
      fuelType.hashCode +
      hasShowroom.hashCode +
      id.hashCode +
      isOfficial.hashCode +
      location.hashCode +
      make.hashCode +
      mileage.hashCode +
      model.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      primaryImageUrl.hashCode +
      slug.hashCode +
      status.hashCode +
      transmission.hashCode +
      vinVerified.hashCode +
      year.hashCode;

  factory MobileCatalogListingResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileCatalogListingResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileCatalogListingResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MobileCatalogListingResponsePriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const MobileCatalogListingResponsePriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
