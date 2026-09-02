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
    this.id,

    this.make,

    this.model,

    this.year,

    this.price,

    this.priceCurrency,

    this.mileage,

    this.location,

    this.primaryImageUrl,

    this.dealerName,

    this.slug,

    this.description,

    this.forParts,

    this.availableByOrder,

    this.dealerVerified,

    this.hasShowroom,

    this.isOfficial,

    this.fuelType,

    this.transmission,

    this.creditAvailable,

    this.barterPossible,

    this.vinVerified,

    this.status,

    this.createdAt,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final MobileCatalogListingResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'primaryImageUrl', required: false, includeIfNull: false)
  final String? primaryImageUrl;

  @JsonKey(name: r'dealerName', required: false, includeIfNull: false)
  final String? dealerName;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'forParts', required: false, includeIfNull: false)
  final bool? forParts;

  @JsonKey(name: r'availableByOrder', required: false, includeIfNull: false)
  final bool? availableByOrder;

  @JsonKey(name: r'dealerVerified', required: false, includeIfNull: false)
  final bool? dealerVerified;

  @JsonKey(name: r'hasShowroom', required: false, includeIfNull: false)
  final bool? hasShowroom;

  @JsonKey(name: r'isOfficial', required: false, includeIfNull: false)
  final bool? isOfficial;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @JsonKey(name: r'creditAvailable', required: false, includeIfNull: false)
  final bool? creditAvailable;

  @JsonKey(name: r'barterPossible', required: false, includeIfNull: false)
  final bool? barterPossible;

  @JsonKey(name: r'vinVerified', required: false, includeIfNull: false)
  final bool? vinVerified;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final String? status;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogListingResponse &&
          other.id == id &&
          other.make == make &&
          other.model == model &&
          other.year == year &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.mileage == mileage &&
          other.location == location &&
          other.primaryImageUrl == primaryImageUrl &&
          other.dealerName == dealerName &&
          other.slug == slug &&
          other.description == description &&
          other.forParts == forParts &&
          other.availableByOrder == availableByOrder &&
          other.dealerVerified == dealerVerified &&
          other.hasShowroom == hasShowroom &&
          other.isOfficial == isOfficial &&
          other.fuelType == fuelType &&
          other.transmission == transmission &&
          other.creditAvailable == creditAvailable &&
          other.barterPossible == barterPossible &&
          other.vinVerified == vinVerified &&
          other.status == status &&
          other.createdAt == createdAt;

  @override
  int get hashCode =>
      id.hashCode +
      make.hashCode +
      model.hashCode +
      year.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      mileage.hashCode +
      location.hashCode +
      primaryImageUrl.hashCode +
      dealerName.hashCode +
      slug.hashCode +
      description.hashCode +
      forParts.hashCode +
      availableByOrder.hashCode +
      dealerVerified.hashCode +
      hasShowroom.hashCode +
      isOfficial.hashCode +
      fuelType.hashCode +
      transmission.hashCode +
      creditAvailable.hashCode +
      barterPossible.hashCode +
      vinVerified.hashCode +
      status.hashCode +
      createdAt.hashCode;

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
