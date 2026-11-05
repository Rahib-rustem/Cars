//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/duty_line_item.dart';
import 'package:avtoline_mobile_api/src/model/media_item.dart';
import 'package:avtoline_mobile_api/src/model/stats_totals.dart';
import 'package:avtoline_mobile_api/src/model/market_price.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'car_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CarResponse {
  /// Returns a new [CarResponse] instance.
  CarResponse({
    this.availableByOrder,

    this.bakuDeliveryPrice,

    this.bakuDeliveryPriceCurrency,

    this.barterPossible,

    this.batteryCapacity,

    this.bodyType,

    this.bumpedAt,

    this.color,

    this.condition,

    this.contactEmail,

    this.contactName,

    this.contactPhone,

    this.country,

    this.createdAt,

    this.createdByName,

    this.creditAvailable,

    this.creditRate,

    this.customsDutyBreakdown,

    this.customsDutyCalculatedAt,

    this.customsDutyEstimate,

    this.customsIncluded,

    this.customsOrigin,

    this.dealerAddress,

    this.dealerId,

    this.dealerLogoUrl,

    this.dealerName,

    this.dealerOfficialRepresentative,

    this.dealerPhone,

    this.dealerSlug,

    this.dealerVerified,

    this.description,

    this.doors,

    this.drivetrain,

    this.engineSize,

    this.estimatedFairPrice,

    this.extraCodes,

    this.extras,

    this.forParts,

    this.fuelType,

    this.generationId,

    this.generationName,

    this.hasHit,

    this.hasShowroom,

    this.horsepower,

    this.id,

    this.isOfficial,

    this.location,

    this.make,

    this.makeId,

    this.marketId,

    this.marketName,

    this.marketPrice,

    this.media,

    this.mileage,

    this.mileageUnit,

    this.model,

    this.modelId,

    this.modificationId,

    this.modificationName,

    this.ownerActiveListingCount,

    this.ownerCreatedAt,

    this.ownerId,

    this.ownerName,

    this.ownerPhone,

    this.painted,

    this.price,

    this.priceBadge,

    this.priceCurrency,

    this.primaryImageUrl,

    this.rejectionReason,

    this.seats,

    this.slug,

    this.stats30d,

    this.status,

    this.transmission,

    this.transportIncluded,

    this.viewCount,

    this.vin,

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
  final CarResponseBakuDeliveryPriceCurrencyEnum? bakuDeliveryPriceCurrency;

  @JsonKey(name: r'barterPossible', required: false, includeIfNull: false)
  final bool? barterPossible;

  @JsonKey(name: r'batteryCapacity', required: false, includeIfNull: false)
  final num? batteryCapacity;

  @JsonKey(name: r'bodyType', required: false, includeIfNull: false)
  final String? bodyType;

  @JsonKey(name: r'bumpedAt', required: false, includeIfNull: false)
  final DateTime? bumpedAt;

  @JsonKey(name: r'color', required: false, includeIfNull: false)
  final String? color;

  @JsonKey(name: r'condition', required: false, includeIfNull: false)
  final CarResponseConditionEnum? condition;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'contactName', required: false, includeIfNull: false)
  final String? contactName;

  @JsonKey(name: r'contactPhone', required: false, includeIfNull: false)
  final String? contactPhone;

  @JsonKey(name: r'country', required: false, includeIfNull: false)
  final String? country;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'createdByName', required: false, includeIfNull: false)
  final String? createdByName;

  @JsonKey(name: r'creditAvailable', required: false, includeIfNull: false)
  final bool? creditAvailable;

  @JsonKey(name: r'creditRate', required: false, includeIfNull: false)
  final num? creditRate;

  @JsonKey(name: r'customsDutyBreakdown', required: false, includeIfNull: false)
  final List<DutyLineItem>? customsDutyBreakdown;

  @JsonKey(
    name: r'customsDutyCalculatedAt',
    required: false,
    includeIfNull: false,
  )
  final DateTime? customsDutyCalculatedAt;

  @JsonKey(name: r'customsDutyEstimate', required: false, includeIfNull: false)
  final num? customsDutyEstimate;

  @JsonKey(name: r'customsIncluded', required: false, includeIfNull: false)
  final bool? customsIncluded;

  @JsonKey(name: r'customsOrigin', required: false, includeIfNull: false)
  final CarResponseCustomsOriginEnum? customsOrigin;

  @JsonKey(name: r'dealerAddress', required: false, includeIfNull: false)
  final String? dealerAddress;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'dealerLogoUrl', required: false, includeIfNull: false)
  final String? dealerLogoUrl;

  @JsonKey(name: r'dealerName', required: false, includeIfNull: false)
  final String? dealerName;

  @JsonKey(
    name: r'dealerOfficialRepresentative',
    required: false,
    includeIfNull: false,
  )
  final bool? dealerOfficialRepresentative;

  @JsonKey(name: r'dealerPhone', required: false, includeIfNull: false)
  final String? dealerPhone;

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

  @JsonKey(name: r'estimatedFairPrice', required: false, includeIfNull: false)
  final num? estimatedFairPrice;

  @JsonKey(name: r'extraCodes', required: false, includeIfNull: false)
  final List<String>? extraCodes;

  @JsonKey(name: r'extras', required: false, includeIfNull: false)
  final List<String>? extras;

  @JsonKey(name: r'forParts', required: false, includeIfNull: false)
  final bool? forParts;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final CarResponseFuelTypeEnum? fuelType;

  @JsonKey(name: r'generationId', required: false, includeIfNull: false)
  final String? generationId;

  @JsonKey(name: r'generationName', required: false, includeIfNull: false)
  final String? generationName;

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

  @JsonKey(name: r'makeId', required: false, includeIfNull: false)
  final String? makeId;

  @JsonKey(name: r'marketId', required: false, includeIfNull: false)
  final String? marketId;

  @JsonKey(name: r'marketName', required: false, includeIfNull: false)
  final String? marketName;

  @JsonKey(name: r'marketPrice', required: false, includeIfNull: false)
  final MarketPrice? marketPrice;

  @JsonKey(name: r'media', required: false, includeIfNull: false)
  final List<MediaItem>? media;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'mileageUnit', required: false, includeIfNull: false)
  final CarResponseMileageUnitEnum? mileageUnit;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(name: r'modelId', required: false, includeIfNull: false)
  final String? modelId;

  @JsonKey(name: r'modificationId', required: false, includeIfNull: false)
  final String? modificationId;

  @JsonKey(name: r'modificationName', required: false, includeIfNull: false)
  final String? modificationName;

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

  @JsonKey(name: r'ownerPhone', required: false, includeIfNull: false)
  final String? ownerPhone;

  @JsonKey(name: r'painted', required: false, includeIfNull: false)
  final bool? painted;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceBadge', required: false, includeIfNull: false)
  final CarResponsePriceBadgeEnum? priceBadge;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final CarResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'primaryImageUrl', required: false, includeIfNull: false)
  final String? primaryImageUrl;

  @JsonKey(name: r'rejectionReason', required: false, includeIfNull: false)
  final String? rejectionReason;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final int? seats;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'stats30d', required: false, includeIfNull: false)
  final StatsTotals? stats30d;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final CarResponseStatusEnum? status;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final CarResponseTransmissionEnum? transmission;

  @JsonKey(name: r'transportIncluded', required: false, includeIfNull: false)
  final bool? transportIncluded;

  @JsonKey(name: r'viewCount', required: false, includeIfNull: false)
  final int? viewCount;

  @JsonKey(name: r'vin', required: false, includeIfNull: false)
  final String? vin;

  @JsonKey(name: r'vinVerified', required: false, includeIfNull: false)
  final bool? vinVerified;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CarResponse &&
          other.availableByOrder == availableByOrder &&
          other.bakuDeliveryPrice == bakuDeliveryPrice &&
          other.bakuDeliveryPriceCurrency == bakuDeliveryPriceCurrency &&
          other.barterPossible == barterPossible &&
          other.batteryCapacity == batteryCapacity &&
          other.bodyType == bodyType &&
          other.bumpedAt == bumpedAt &&
          other.color == color &&
          other.condition == condition &&
          other.contactEmail == contactEmail &&
          other.contactName == contactName &&
          other.contactPhone == contactPhone &&
          other.country == country &&
          other.createdAt == createdAt &&
          other.createdByName == createdByName &&
          other.creditAvailable == creditAvailable &&
          other.creditRate == creditRate &&
          other.customsDutyBreakdown == customsDutyBreakdown &&
          other.customsDutyCalculatedAt == customsDutyCalculatedAt &&
          other.customsDutyEstimate == customsDutyEstimate &&
          other.customsIncluded == customsIncluded &&
          other.customsOrigin == customsOrigin &&
          other.dealerAddress == dealerAddress &&
          other.dealerId == dealerId &&
          other.dealerLogoUrl == dealerLogoUrl &&
          other.dealerName == dealerName &&
          other.dealerOfficialRepresentative == dealerOfficialRepresentative &&
          other.dealerPhone == dealerPhone &&
          other.dealerSlug == dealerSlug &&
          other.dealerVerified == dealerVerified &&
          other.description == description &&
          other.doors == doors &&
          other.drivetrain == drivetrain &&
          other.engineSize == engineSize &&
          other.estimatedFairPrice == estimatedFairPrice &&
          other.extraCodes == extraCodes &&
          other.extras == extras &&
          other.forParts == forParts &&
          other.fuelType == fuelType &&
          other.generationId == generationId &&
          other.generationName == generationName &&
          other.hasHit == hasHit &&
          other.hasShowroom == hasShowroom &&
          other.horsepower == horsepower &&
          other.id == id &&
          other.isOfficial == isOfficial &&
          other.location == location &&
          other.make == make &&
          other.makeId == makeId &&
          other.marketId == marketId &&
          other.marketName == marketName &&
          other.marketPrice == marketPrice &&
          other.media == media &&
          other.mileage == mileage &&
          other.mileageUnit == mileageUnit &&
          other.model == model &&
          other.modelId == modelId &&
          other.modificationId == modificationId &&
          other.modificationName == modificationName &&
          other.ownerActiveListingCount == ownerActiveListingCount &&
          other.ownerCreatedAt == ownerCreatedAt &&
          other.ownerId == ownerId &&
          other.ownerName == ownerName &&
          other.ownerPhone == ownerPhone &&
          other.painted == painted &&
          other.price == price &&
          other.priceBadge == priceBadge &&
          other.priceCurrency == priceCurrency &&
          other.primaryImageUrl == primaryImageUrl &&
          other.rejectionReason == rejectionReason &&
          other.seats == seats &&
          other.slug == slug &&
          other.stats30d == stats30d &&
          other.status == status &&
          other.transmission == transmission &&
          other.transportIncluded == transportIncluded &&
          other.viewCount == viewCount &&
          other.vin == vin &&
          other.vinVerified == vinVerified &&
          other.year == year;

  @override
  int get hashCode =>
      availableByOrder.hashCode +
      bakuDeliveryPrice.hashCode +
      bakuDeliveryPriceCurrency.hashCode +
      barterPossible.hashCode +
      batteryCapacity.hashCode +
      bodyType.hashCode +
      bumpedAt.hashCode +
      color.hashCode +
      condition.hashCode +
      contactEmail.hashCode +
      contactName.hashCode +
      contactPhone.hashCode +
      country.hashCode +
      createdAt.hashCode +
      createdByName.hashCode +
      creditAvailable.hashCode +
      creditRate.hashCode +
      customsDutyBreakdown.hashCode +
      customsDutyCalculatedAt.hashCode +
      customsDutyEstimate.hashCode +
      customsIncluded.hashCode +
      customsOrigin.hashCode +
      dealerAddress.hashCode +
      dealerId.hashCode +
      dealerLogoUrl.hashCode +
      dealerName.hashCode +
      dealerOfficialRepresentative.hashCode +
      dealerPhone.hashCode +
      dealerSlug.hashCode +
      dealerVerified.hashCode +
      description.hashCode +
      doors.hashCode +
      drivetrain.hashCode +
      engineSize.hashCode +
      estimatedFairPrice.hashCode +
      extraCodes.hashCode +
      extras.hashCode +
      forParts.hashCode +
      fuelType.hashCode +
      generationId.hashCode +
      generationName.hashCode +
      hasHit.hashCode +
      hasShowroom.hashCode +
      horsepower.hashCode +
      id.hashCode +
      isOfficial.hashCode +
      location.hashCode +
      make.hashCode +
      makeId.hashCode +
      marketId.hashCode +
      marketName.hashCode +
      marketPrice.hashCode +
      media.hashCode +
      mileage.hashCode +
      mileageUnit.hashCode +
      model.hashCode +
      modelId.hashCode +
      modificationId.hashCode +
      modificationName.hashCode +
      ownerActiveListingCount.hashCode +
      ownerCreatedAt.hashCode +
      ownerId.hashCode +
      ownerName.hashCode +
      ownerPhone.hashCode +
      painted.hashCode +
      price.hashCode +
      priceBadge.hashCode +
      priceCurrency.hashCode +
      primaryImageUrl.hashCode +
      rejectionReason.hashCode +
      seats.hashCode +
      slug.hashCode +
      stats30d.hashCode +
      status.hashCode +
      transmission.hashCode +
      transportIncluded.hashCode +
      viewCount.hashCode +
      vin.hashCode +
      vinVerified.hashCode +
      year.hashCode;

  factory CarResponse.fromJson(Map<String, dynamic> json) =>
      _$CarResponseFromJson(json);

  Map<String, dynamic> toJson() => _$CarResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum CarResponseBakuDeliveryPriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const CarResponseBakuDeliveryPriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponseConditionEnum {
  @JsonValue(r'NEW')
  NEW(r'NEW'),
  @JsonValue(r'USED')
  USED(r'USED'),
  @JsonValue(r'CERTIFIED_PRE_OWNED')
  CERTIFIED_PRE_OWNED(r'CERTIFIED_PRE_OWNED');

  const CarResponseConditionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponseCustomsOriginEnum {
  @JsonValue(r'OTHER')
  OTHER(r'OTHER'),
  @JsonValue(r'FREE_TRADE')
  FREE_TRADE(r'FREE_TRADE');

  const CarResponseCustomsOriginEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponseFuelTypeEnum {
  @JsonValue(r'GASOLINE')
  GASOLINE(r'GASOLINE'),
  @JsonValue(r'DIESEL')
  DIESEL(r'DIESEL'),
  @JsonValue(r'ELECTRIC')
  ELECTRIC(r'ELECTRIC'),
  @JsonValue(r'HYBRID')
  HYBRID(r'HYBRID'),
  @JsonValue(r'PLUG_IN_HYBRID')
  PLUG_IN_HYBRID(r'PLUG_IN_HYBRID'),
  @JsonValue(r'LPG')
  LPG(r'LPG'),
  @JsonValue(r'CNG')
  CNG(r'CNG');

  const CarResponseFuelTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponseMileageUnitEnum {
  @JsonValue(r'km')
  km(r'km'),
  @JsonValue(r'mi')
  mi(r'mi');

  const CarResponseMileageUnitEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponsePriceBadgeEnum {
  @JsonValue(r'GREAT_DEAL')
  GREAT_DEAL(r'GREAT_DEAL'),
  @JsonValue(r'GOOD_PRICE')
  GOOD_PRICE(r'GOOD_PRICE'),
  @JsonValue(r'FAIR')
  FAIR(r'FAIR'),
  @JsonValue(r'HIGH_PRICE')
  HIGH_PRICE(r'HIGH_PRICE'),
  @JsonValue(r'OVERPRICED')
  OVERPRICED(r'OVERPRICED'),
  @JsonValue(r'INSUFFICIENT_DATA')
  INSUFFICIENT_DATA(r'INSUFFICIENT_DATA');

  const CarResponsePriceBadgeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponsePriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const CarResponsePriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponseStatusEnum {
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

  const CarResponseStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CarResponseTransmissionEnum {
  @JsonValue(r'MANUAL')
  MANUAL(r'MANUAL'),
  @JsonValue(r'AUTOMATIC')
  AUTOMATIC(r'AUTOMATIC'),
  @JsonValue(r'SEMI_AUTOMATIC')
  SEMI_AUTOMATIC(r'SEMI_AUTOMATIC'),
  @JsonValue(r'CVT')
  CVT(r'CVT');

  const CarResponseTransmissionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
