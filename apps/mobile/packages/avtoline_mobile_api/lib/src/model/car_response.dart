//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/media_item.dart';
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
    this.id,

    this.make,

    this.model,

    this.makeId,

    this.modelId,

    this.year,

    this.price,

    this.priceCurrency,

    this.mileage,

    this.mileageUnit,

    this.color,

    this.fuelType,

    this.transmission,

    this.condition,

    this.status,

    this.bodyType,

    this.engineSize,

    this.horsepower,

    this.doors,

    this.seats,

    this.generationId,

    this.modificationId,

    this.generationName,

    this.modificationName,

    this.drivetrain,

    this.marketId,

    this.marketName,

    this.extras,

    this.extraCodes,

    this.description,

    this.vin,

    this.location,

    this.country,

    this.contactName,

    this.contactPhone,

    this.contactEmail,

    this.viewCount,

    this.bumpedAt,

    this.isOfficial,

    this.hasShowroom,

    this.vinVerified,

    this.availableByOrder,

    this.customsIncluded,

    this.creditAvailable,

    this.creditRate,

    this.barterPossible,

    this.hasHit,

    this.painted,

    this.forParts,

    this.priceBadge,

    this.estimatedFairPrice,

    this.slug,

    this.rejectionReason,

    this.dealerId,

    this.dealerName,

    this.dealerSlug,

    this.dealerVerified,

    this.dealerOfficialRepresentative,

    this.dealerPhone,

    this.ownerId,

    this.ownerName,

    this.ownerPhone,

    this.primaryImageUrl,

    this.media,

    this.createdAt,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(name: r'makeId', required: false, includeIfNull: false)
  final String? makeId;

  @JsonKey(name: r'modelId', required: false, includeIfNull: false)
  final String? modelId;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final CarResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'mileageUnit', required: false, includeIfNull: false)
  final CarResponseMileageUnitEnum? mileageUnit;

  @JsonKey(name: r'color', required: false, includeIfNull: false)
  final String? color;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final CarResponseFuelTypeEnum? fuelType;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final CarResponseTransmissionEnum? transmission;

  @JsonKey(name: r'condition', required: false, includeIfNull: false)
  final CarResponseConditionEnum? condition;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final CarResponseStatusEnum? status;

  @JsonKey(name: r'bodyType', required: false, includeIfNull: false)
  final String? bodyType;

  @JsonKey(name: r'engineSize', required: false, includeIfNull: false)
  final int? engineSize;

  @JsonKey(name: r'horsepower', required: false, includeIfNull: false)
  final int? horsepower;

  @JsonKey(name: r'doors', required: false, includeIfNull: false)
  final int? doors;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final int? seats;

  @JsonKey(name: r'generationId', required: false, includeIfNull: false)
  final String? generationId;

  @JsonKey(name: r'modificationId', required: false, includeIfNull: false)
  final String? modificationId;

  @JsonKey(name: r'generationName', required: false, includeIfNull: false)
  final String? generationName;

  @JsonKey(name: r'modificationName', required: false, includeIfNull: false)
  final String? modificationName;

  @JsonKey(name: r'drivetrain', required: false, includeIfNull: false)
  final String? drivetrain;

  @JsonKey(name: r'marketId', required: false, includeIfNull: false)
  final String? marketId;

  @JsonKey(name: r'marketName', required: false, includeIfNull: false)
  final String? marketName;

  @JsonKey(name: r'extras', required: false, includeIfNull: false)
  final List<String>? extras;

  @JsonKey(name: r'extraCodes', required: false, includeIfNull: false)
  final List<String>? extraCodes;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'vin', required: false, includeIfNull: false)
  final String? vin;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'country', required: false, includeIfNull: false)
  final String? country;

  @JsonKey(name: r'contactName', required: false, includeIfNull: false)
  final String? contactName;

  @JsonKey(name: r'contactPhone', required: false, includeIfNull: false)
  final String? contactPhone;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'viewCount', required: false, includeIfNull: false)
  final int? viewCount;

  @JsonKey(name: r'bumpedAt', required: false, includeIfNull: false)
  final DateTime? bumpedAt;

  @JsonKey(name: r'isOfficial', required: false, includeIfNull: false)
  final bool? isOfficial;

  @JsonKey(name: r'hasShowroom', required: false, includeIfNull: false)
  final bool? hasShowroom;

  @JsonKey(name: r'vinVerified', required: false, includeIfNull: false)
  final bool? vinVerified;

  @JsonKey(name: r'availableByOrder', required: false, includeIfNull: false)
  final bool? availableByOrder;

  @JsonKey(name: r'customsIncluded', required: false, includeIfNull: false)
  final bool? customsIncluded;

  @JsonKey(name: r'creditAvailable', required: false, includeIfNull: false)
  final bool? creditAvailable;

  @JsonKey(name: r'creditRate', required: false, includeIfNull: false)
  final num? creditRate;

  @JsonKey(name: r'barterPossible', required: false, includeIfNull: false)
  final bool? barterPossible;

  @JsonKey(name: r'hasHit', required: false, includeIfNull: false)
  final bool? hasHit;

  @JsonKey(name: r'painted', required: false, includeIfNull: false)
  final bool? painted;

  @JsonKey(name: r'forParts', required: false, includeIfNull: false)
  final bool? forParts;

  @JsonKey(name: r'priceBadge', required: false, includeIfNull: false)
  final CarResponsePriceBadgeEnum? priceBadge;

  @JsonKey(name: r'estimatedFairPrice', required: false, includeIfNull: false)
  final num? estimatedFairPrice;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'rejectionReason', required: false, includeIfNull: false)
  final String? rejectionReason;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'dealerName', required: false, includeIfNull: false)
  final String? dealerName;

  @JsonKey(name: r'dealerSlug', required: false, includeIfNull: false)
  final String? dealerSlug;

  @JsonKey(name: r'dealerVerified', required: false, includeIfNull: false)
  final bool? dealerVerified;

  @JsonKey(
    name: r'dealerOfficialRepresentative',
    required: false,
    includeIfNull: false,
  )
  final bool? dealerOfficialRepresentative;

  @JsonKey(name: r'dealerPhone', required: false, includeIfNull: false)
  final String? dealerPhone;

  @JsonKey(name: r'ownerId', required: false, includeIfNull: false)
  final int? ownerId;

  @JsonKey(name: r'ownerName', required: false, includeIfNull: false)
  final String? ownerName;

  @JsonKey(name: r'ownerPhone', required: false, includeIfNull: false)
  final String? ownerPhone;

  @JsonKey(name: r'primaryImageUrl', required: false, includeIfNull: false)
  final String? primaryImageUrl;

  @JsonKey(name: r'media', required: false, includeIfNull: false)
  final List<MediaItem>? media;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CarResponse &&
          other.id == id &&
          other.make == make &&
          other.model == model &&
          other.makeId == makeId &&
          other.modelId == modelId &&
          other.year == year &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.mileage == mileage &&
          other.mileageUnit == mileageUnit &&
          other.color == color &&
          other.fuelType == fuelType &&
          other.transmission == transmission &&
          other.condition == condition &&
          other.status == status &&
          other.bodyType == bodyType &&
          other.engineSize == engineSize &&
          other.horsepower == horsepower &&
          other.doors == doors &&
          other.seats == seats &&
          other.generationId == generationId &&
          other.modificationId == modificationId &&
          other.generationName == generationName &&
          other.modificationName == modificationName &&
          other.drivetrain == drivetrain &&
          other.marketId == marketId &&
          other.marketName == marketName &&
          other.extras == extras &&
          other.extraCodes == extraCodes &&
          other.description == description &&
          other.vin == vin &&
          other.location == location &&
          other.country == country &&
          other.contactName == contactName &&
          other.contactPhone == contactPhone &&
          other.contactEmail == contactEmail &&
          other.viewCount == viewCount &&
          other.bumpedAt == bumpedAt &&
          other.isOfficial == isOfficial &&
          other.hasShowroom == hasShowroom &&
          other.vinVerified == vinVerified &&
          other.availableByOrder == availableByOrder &&
          other.customsIncluded == customsIncluded &&
          other.creditAvailable == creditAvailable &&
          other.creditRate == creditRate &&
          other.barterPossible == barterPossible &&
          other.hasHit == hasHit &&
          other.painted == painted &&
          other.forParts == forParts &&
          other.priceBadge == priceBadge &&
          other.estimatedFairPrice == estimatedFairPrice &&
          other.slug == slug &&
          other.rejectionReason == rejectionReason &&
          other.dealerId == dealerId &&
          other.dealerName == dealerName &&
          other.dealerSlug == dealerSlug &&
          other.dealerVerified == dealerVerified &&
          other.dealerOfficialRepresentative == dealerOfficialRepresentative &&
          other.dealerPhone == dealerPhone &&
          other.ownerId == ownerId &&
          other.ownerName == ownerName &&
          other.ownerPhone == ownerPhone &&
          other.primaryImageUrl == primaryImageUrl &&
          other.media == media &&
          other.createdAt == createdAt;

  @override
  int get hashCode =>
      id.hashCode +
      make.hashCode +
      model.hashCode +
      makeId.hashCode +
      modelId.hashCode +
      year.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      mileage.hashCode +
      mileageUnit.hashCode +
      color.hashCode +
      fuelType.hashCode +
      transmission.hashCode +
      condition.hashCode +
      status.hashCode +
      bodyType.hashCode +
      engineSize.hashCode +
      horsepower.hashCode +
      doors.hashCode +
      seats.hashCode +
      generationId.hashCode +
      modificationId.hashCode +
      generationName.hashCode +
      modificationName.hashCode +
      drivetrain.hashCode +
      marketId.hashCode +
      marketName.hashCode +
      extras.hashCode +
      extraCodes.hashCode +
      description.hashCode +
      vin.hashCode +
      location.hashCode +
      country.hashCode +
      contactName.hashCode +
      contactPhone.hashCode +
      contactEmail.hashCode +
      viewCount.hashCode +
      bumpedAt.hashCode +
      isOfficial.hashCode +
      hasShowroom.hashCode +
      vinVerified.hashCode +
      availableByOrder.hashCode +
      customsIncluded.hashCode +
      creditAvailable.hashCode +
      creditRate.hashCode +
      barterPossible.hashCode +
      hasHit.hashCode +
      painted.hashCode +
      forParts.hashCode +
      priceBadge.hashCode +
      estimatedFairPrice.hashCode +
      slug.hashCode +
      rejectionReason.hashCode +
      dealerId.hashCode +
      dealerName.hashCode +
      dealerSlug.hashCode +
      dealerVerified.hashCode +
      dealerOfficialRepresentative.hashCode +
      dealerPhone.hashCode +
      ownerId.hashCode +
      ownerName.hashCode +
      ownerPhone.hashCode +
      primaryImageUrl.hashCode +
      media.hashCode +
      createdAt.hashCode;

  factory CarResponse.fromJson(Map<String, dynamic> json) =>
      _$CarResponseFromJson(json);

  Map<String, dynamic> toJson() => _$CarResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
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

enum CarResponseStatusEnum {
  @JsonValue(r'PENDING_REVIEW')
  PENDING_REVIEW(r'PENDING_REVIEW'),
  @JsonValue(r'ACTIVE')
  ACTIVE(r'ACTIVE'),
  @JsonValue(r'SOLD')
  SOLD(r'SOLD'),
  @JsonValue(r'REJECTED')
  REJECTED(r'REJECTED'),
  @JsonValue(r'ARCHIVED')
  ARCHIVED(r'ARCHIVED');

  const CarResponseStatusEnum(this.value);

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
