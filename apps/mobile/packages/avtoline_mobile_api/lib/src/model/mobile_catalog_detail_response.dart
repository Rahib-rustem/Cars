//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/mobile_catalog_media_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_catalog_detail_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileCatalogDetailResponse {
  /// Returns a new [MobileCatalogDetailResponse] instance.
  MobileCatalogDetailResponse({
    this.availableByOrder,

    this.bakuDeliveryPrice,

    this.bakuDeliveryPriceCurrency,

    this.barterPossible,

    this.bodyType,

    this.color,

    this.condition,

    this.contactName,

    this.createdAt,

    this.creditAvailable,

    this.customsDutyEstimate,

    this.customsIncluded,

    this.dealerName,

    this.dealerOfficialRepresentative,

    this.dealerSlug,

    this.dealerVerified,

    this.description,

    this.doors,

    this.drivetrain,

    this.engineSize,

    this.extras,

    this.forParts,

    this.fuelType,

    this.hasHit,

    this.hasShowroom,

    this.horsepower,

    this.id,

    this.isOfficial,

    this.location,

    this.make,

    this.marketId,

    this.marketName,

    this.media,

    this.mileage,

    this.mileageUnit,

    this.model,

    this.ownerActiveListingCount,

    this.ownerCreatedAt,

    this.ownerId,

    this.ownerName,

    this.painted,

    this.price,

    this.priceCurrency,

    this.seats,

    this.sellerType,

    this.slug,

    this.status,

    this.transmission,

    this.viewCount,

    this.vinVerified,

    this.year,
  });

  @JsonKey(name: r'availableByOrder', required: false, includeIfNull: false)
  final bool? availableByOrder;

  @JsonKey(name: r'bakuDeliveryPrice', required: false, includeIfNull: false)
  final num? bakuDeliveryPrice;

  @JsonKey(
    name: r'bakuDeliveryPriceCurrency',
    required: false,
    includeIfNull: false,
  )
  final MobileCatalogDetailResponseBakuDeliveryPriceCurrencyEnum?
  bakuDeliveryPriceCurrency;

  @JsonKey(name: r'barterPossible', required: false, includeIfNull: false)
  final bool? barterPossible;

  @JsonKey(name: r'bodyType', required: false, includeIfNull: false)
  final String? bodyType;

  @JsonKey(name: r'color', required: false, includeIfNull: false)
  final String? color;

  @JsonKey(name: r'condition', required: false, includeIfNull: false)
  final String? condition;

  @JsonKey(name: r'contactName', required: false, includeIfNull: false)
  final String? contactName;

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

  @JsonKey(
    name: r'dealerOfficialRepresentative',
    required: false,
    includeIfNull: false,
  )
  final bool? dealerOfficialRepresentative;

  @JsonKey(name: r'dealerSlug', required: false, includeIfNull: false)
  final String? dealerSlug;

  @JsonKey(name: r'dealerVerified', required: false, includeIfNull: false)
  final bool? dealerVerified;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'doors', required: false, includeIfNull: false)
  final int? doors;

  @JsonKey(name: r'drivetrain', required: false, includeIfNull: false)
  final String? drivetrain;

  @JsonKey(name: r'engineSize', required: false, includeIfNull: false)
  final int? engineSize;

  @JsonKey(name: r'extras', required: false, includeIfNull: false)
  final List<String>? extras;

  @JsonKey(name: r'forParts', required: false, includeIfNull: false)
  final bool? forParts;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'hasHit', required: false, includeIfNull: false)
  final bool? hasHit;

  @JsonKey(name: r'hasShowroom', required: false, includeIfNull: false)
  final bool? hasShowroom;

  @JsonKey(name: r'horsepower', required: false, includeIfNull: false)
  final int? horsepower;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'isOfficial', required: false, includeIfNull: false)
  final bool? isOfficial;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @JsonKey(name: r'marketId', required: false, includeIfNull: false)
  final String? marketId;

  @JsonKey(name: r'marketName', required: false, includeIfNull: false)
  final String? marketName;

  @JsonKey(name: r'media', required: false, includeIfNull: false)
  final List<MobileCatalogMediaResponse>? media;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'mileageUnit', required: false, includeIfNull: false)
  final String? mileageUnit;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(
    name: r'ownerActiveListingCount',
    required: false,
    includeIfNull: false,
  )
  final int? ownerActiveListingCount;

  @JsonKey(name: r'ownerCreatedAt', required: false, includeIfNull: false)
  final DateTime? ownerCreatedAt;

  @JsonKey(name: r'ownerId', required: false, includeIfNull: false)
  final int? ownerId;

  @JsonKey(name: r'ownerName', required: false, includeIfNull: false)
  final String? ownerName;

  @JsonKey(name: r'painted', required: false, includeIfNull: false)
  final bool? painted;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final MobileCatalogDetailResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final int? seats;

  @JsonKey(name: r'sellerType', required: false, includeIfNull: false)
  final String? sellerType;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final String? status;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @JsonKey(name: r'viewCount', required: false, includeIfNull: false)
  final int? viewCount;

  @JsonKey(name: r'vinVerified', required: false, includeIfNull: false)
  final bool? vinVerified;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogDetailResponse &&
          other.availableByOrder == availableByOrder &&
          other.bakuDeliveryPrice == bakuDeliveryPrice &&
          other.bakuDeliveryPriceCurrency == bakuDeliveryPriceCurrency &&
          other.barterPossible == barterPossible &&
          other.bodyType == bodyType &&
          other.color == color &&
          other.condition == condition &&
          other.contactName == contactName &&
          other.createdAt == createdAt &&
          other.creditAvailable == creditAvailable &&
          other.customsDutyEstimate == customsDutyEstimate &&
          other.customsIncluded == customsIncluded &&
          other.dealerName == dealerName &&
          other.dealerOfficialRepresentative == dealerOfficialRepresentative &&
          other.dealerSlug == dealerSlug &&
          other.dealerVerified == dealerVerified &&
          other.description == description &&
          other.doors == doors &&
          other.drivetrain == drivetrain &&
          other.engineSize == engineSize &&
          other.extras == extras &&
          other.forParts == forParts &&
          other.fuelType == fuelType &&
          other.hasHit == hasHit &&
          other.hasShowroom == hasShowroom &&
          other.horsepower == horsepower &&
          other.id == id &&
          other.isOfficial == isOfficial &&
          other.location == location &&
          other.make == make &&
          other.marketId == marketId &&
          other.marketName == marketName &&
          other.media == media &&
          other.mileage == mileage &&
          other.mileageUnit == mileageUnit &&
          other.model == model &&
          other.ownerActiveListingCount == ownerActiveListingCount &&
          other.ownerCreatedAt == ownerCreatedAt &&
          other.ownerId == ownerId &&
          other.ownerName == ownerName &&
          other.painted == painted &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.seats == seats &&
          other.sellerType == sellerType &&
          other.slug == slug &&
          other.status == status &&
          other.transmission == transmission &&
          other.viewCount == viewCount &&
          other.vinVerified == vinVerified &&
          other.year == year;

  @override
  int get hashCode =>
      availableByOrder.hashCode +
      bakuDeliveryPrice.hashCode +
      bakuDeliveryPriceCurrency.hashCode +
      barterPossible.hashCode +
      bodyType.hashCode +
      color.hashCode +
      condition.hashCode +
      contactName.hashCode +
      createdAt.hashCode +
      creditAvailable.hashCode +
      customsDutyEstimate.hashCode +
      customsIncluded.hashCode +
      dealerName.hashCode +
      dealerOfficialRepresentative.hashCode +
      dealerSlug.hashCode +
      dealerVerified.hashCode +
      description.hashCode +
      doors.hashCode +
      drivetrain.hashCode +
      engineSize.hashCode +
      extras.hashCode +
      forParts.hashCode +
      fuelType.hashCode +
      hasHit.hashCode +
      hasShowroom.hashCode +
      horsepower.hashCode +
      id.hashCode +
      isOfficial.hashCode +
      location.hashCode +
      make.hashCode +
      marketId.hashCode +
      marketName.hashCode +
      media.hashCode +
      mileage.hashCode +
      mileageUnit.hashCode +
      model.hashCode +
      ownerActiveListingCount.hashCode +
      ownerCreatedAt.hashCode +
      ownerId.hashCode +
      ownerName.hashCode +
      painted.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      seats.hashCode +
      sellerType.hashCode +
      slug.hashCode +
      status.hashCode +
      transmission.hashCode +
      viewCount.hashCode +
      vinVerified.hashCode +
      year.hashCode;

  factory MobileCatalogDetailResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileCatalogDetailResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileCatalogDetailResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MobileCatalogDetailResponseBakuDeliveryPriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const MobileCatalogDetailResponseBakuDeliveryPriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum MobileCatalogDetailResponsePriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const MobileCatalogDetailResponsePriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
