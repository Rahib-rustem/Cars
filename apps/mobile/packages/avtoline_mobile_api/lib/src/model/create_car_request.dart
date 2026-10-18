//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/image_dimension.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_car_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateCarRequest {
  /// Returns a new [CreateCarRequest] instance.
  CreateCarRequest({
    this.availableByOrder,

    this.barterPossible,

    this.batteryCapacity,

    this.bodyType,

    required this.color,

    required this.condition,

    this.contactEmail,

    required this.contactName,

    required this.contactPhone,

    this.country,

    this.creditAvailable,

    this.creditRate,

    this.customsIncluded,

    this.customsOrigin,

    this.customsShown,

    this.description,

    this.doors,

    this.drivetrain,

    this.engineSize,

    this.extras,

    this.forParts,

    required this.fuelType,

    this.generationId,

    this.hasHit,

    this.hasShowroom,

    this.horsepower,

    this.imageDimensions,

    required this.imageUrls,

    this.isOfficial,

    this.location,

    required this.make,

    this.marketId,

    required this.mileage,

    this.mileageUnit,

    required this.model,

    this.modificationId,

    this.painted,

    required this.price,

    this.priceCurrency,

    this.seats,

    required this.transmission,

    this.transportCost,

    this.transportCostCurrency,

    this.transportIncluded,

    this.videoUrl,

    this.vin,

    this.vinVerified,

    required this.year,
  });

  @JsonKey(name: r'availableByOrder', required: false, includeIfNull: false)
  final bool? availableByOrder;

  @JsonKey(name: r'barterPossible', required: false, includeIfNull: false)
  final bool? barterPossible;

  // minimum: 0.0
  @JsonKey(name: r'batteryCapacity', required: false, includeIfNull: false)
  final num? batteryCapacity;

  @JsonKey(name: r'bodyType', required: false, includeIfNull: false)
  final String? bodyType;

  @JsonKey(name: r'color', required: true, includeIfNull: false)
  final String color;

  @JsonKey(name: r'condition', required: true, includeIfNull: false)
  final CreateCarRequestConditionEnum condition;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'contactName', required: true, includeIfNull: false)
  final String contactName;

  @JsonKey(name: r'contactPhone', required: true, includeIfNull: false)
  final String contactPhone;

  @JsonKey(name: r'country', required: false, includeIfNull: false)
  final String? country;

  @JsonKey(name: r'creditAvailable', required: false, includeIfNull: false)
  final bool? creditAvailable;

  // minimum: 0.0
  // maximum: 100.0
  @JsonKey(name: r'creditRate', required: false, includeIfNull: false)
  final num? creditRate;

  @JsonKey(name: r'customsIncluded', required: false, includeIfNull: false)
  final bool? customsIncluded;

  @JsonKey(name: r'customsOrigin', required: false, includeIfNull: false)
  final CreateCarRequestCustomsOriginEnum? customsOrigin;

  @JsonKey(name: r'customsShown', required: false, includeIfNull: false)
  final bool? customsShown;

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

  @JsonKey(name: r'fuelType', required: true, includeIfNull: false)
  final CreateCarRequestFuelTypeEnum fuelType;

  @JsonKey(name: r'generationId', required: false, includeIfNull: false)
  final String? generationId;

  @JsonKey(name: r'hasHit', required: false, includeIfNull: false)
  final bool? hasHit;

  @JsonKey(name: r'hasShowroom', required: false, includeIfNull: false)
  final bool? hasShowroom;

  @JsonKey(name: r'horsepower', required: false, includeIfNull: false)
  final int? horsepower;

  @JsonKey(name: r'imageDimensions', required: false, includeIfNull: false)
  final List<ImageDimension>? imageDimensions;

  @JsonKey(name: r'imageUrls', required: true, includeIfNull: false)
  final List<String> imageUrls;

  @JsonKey(name: r'isOfficial', required: false, includeIfNull: false)
  final bool? isOfficial;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'make', required: true, includeIfNull: false)
  final String make;

  @JsonKey(name: r'marketId', required: false, includeIfNull: false)
  final String? marketId;

  // minimum: 0
  @JsonKey(name: r'mileage', required: true, includeIfNull: false)
  final int mileage;

  @JsonKey(name: r'mileageUnit', required: false, includeIfNull: false)
  final CreateCarRequestMileageUnitEnum? mileageUnit;

  @JsonKey(name: r'model', required: true, includeIfNull: false)
  final String model;

  @JsonKey(name: r'modificationId', required: false, includeIfNull: false)
  final String? modificationId;

  @JsonKey(name: r'painted', required: false, includeIfNull: false)
  final bool? painted;

  // minimum: 0.01
  @JsonKey(name: r'price', required: true, includeIfNull: false)
  final num price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final CreateCarRequestPriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final int? seats;

  @JsonKey(name: r'transmission', required: true, includeIfNull: false)
  final CreateCarRequestTransmissionEnum transmission;

  // minimum: 0.01
  // maximum: 10000000
  @JsonKey(name: r'transportCost', required: false, includeIfNull: false)
  final num? transportCost;

  @JsonKey(
    name: r'transportCostCurrency',
    required: false,
    includeIfNull: false,
  )
  final CreateCarRequestTransportCostCurrencyEnum? transportCostCurrency;

  @JsonKey(name: r'transportIncluded', required: false, includeIfNull: false)
  final bool? transportIncluded;

  @JsonKey(name: r'videoUrl', required: false, includeIfNull: false)
  final String? videoUrl;

  @JsonKey(name: r'vin', required: false, includeIfNull: false)
  final String? vin;

  @JsonKey(name: r'vinVerified', required: false, includeIfNull: false)
  final bool? vinVerified;

  // minimum: 1900
  // maximum: 2030
  @JsonKey(name: r'year', required: true, includeIfNull: false)
  final int year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CreateCarRequest &&
          other.availableByOrder == availableByOrder &&
          other.barterPossible == barterPossible &&
          other.batteryCapacity == batteryCapacity &&
          other.bodyType == bodyType &&
          other.color == color &&
          other.condition == condition &&
          other.contactEmail == contactEmail &&
          other.contactName == contactName &&
          other.contactPhone == contactPhone &&
          other.country == country &&
          other.creditAvailable == creditAvailable &&
          other.creditRate == creditRate &&
          other.customsIncluded == customsIncluded &&
          other.customsOrigin == customsOrigin &&
          other.customsShown == customsShown &&
          other.description == description &&
          other.doors == doors &&
          other.drivetrain == drivetrain &&
          other.engineSize == engineSize &&
          other.extras == extras &&
          other.forParts == forParts &&
          other.fuelType == fuelType &&
          other.generationId == generationId &&
          other.hasHit == hasHit &&
          other.hasShowroom == hasShowroom &&
          other.horsepower == horsepower &&
          other.imageDimensions == imageDimensions &&
          other.imageUrls == imageUrls &&
          other.isOfficial == isOfficial &&
          other.location == location &&
          other.make == make &&
          other.marketId == marketId &&
          other.mileage == mileage &&
          other.mileageUnit == mileageUnit &&
          other.model == model &&
          other.modificationId == modificationId &&
          other.painted == painted &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.seats == seats &&
          other.transmission == transmission &&
          other.transportCost == transportCost &&
          other.transportCostCurrency == transportCostCurrency &&
          other.transportIncluded == transportIncluded &&
          other.videoUrl == videoUrl &&
          other.vin == vin &&
          other.vinVerified == vinVerified &&
          other.year == year;

  @override
  int get hashCode =>
      availableByOrder.hashCode +
      barterPossible.hashCode +
      batteryCapacity.hashCode +
      bodyType.hashCode +
      color.hashCode +
      condition.hashCode +
      contactEmail.hashCode +
      contactName.hashCode +
      contactPhone.hashCode +
      country.hashCode +
      creditAvailable.hashCode +
      creditRate.hashCode +
      customsIncluded.hashCode +
      customsOrigin.hashCode +
      customsShown.hashCode +
      description.hashCode +
      doors.hashCode +
      drivetrain.hashCode +
      engineSize.hashCode +
      extras.hashCode +
      forParts.hashCode +
      fuelType.hashCode +
      generationId.hashCode +
      hasHit.hashCode +
      hasShowroom.hashCode +
      horsepower.hashCode +
      imageDimensions.hashCode +
      imageUrls.hashCode +
      isOfficial.hashCode +
      location.hashCode +
      make.hashCode +
      marketId.hashCode +
      mileage.hashCode +
      mileageUnit.hashCode +
      model.hashCode +
      modificationId.hashCode +
      painted.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      seats.hashCode +
      transmission.hashCode +
      transportCost.hashCode +
      transportCostCurrency.hashCode +
      transportIncluded.hashCode +
      videoUrl.hashCode +
      vin.hashCode +
      vinVerified.hashCode +
      year.hashCode;

  factory CreateCarRequest.fromJson(Map<String, dynamic> json) =>
      _$CreateCarRequestFromJson(json);

  Map<String, dynamic> toJson() => _$CreateCarRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum CreateCarRequestConditionEnum {
  @JsonValue(r'NEW')
  NEW(r'NEW'),
  @JsonValue(r'USED')
  USED(r'USED'),
  @JsonValue(r'CERTIFIED_PRE_OWNED')
  CERTIFIED_PRE_OWNED(r'CERTIFIED_PRE_OWNED');

  const CreateCarRequestConditionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CreateCarRequestCustomsOriginEnum {
  @JsonValue(r'OTHER')
  OTHER(r'OTHER'),
  @JsonValue(r'FREE_TRADE')
  FREE_TRADE(r'FREE_TRADE');

  const CreateCarRequestCustomsOriginEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CreateCarRequestFuelTypeEnum {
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

  const CreateCarRequestFuelTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CreateCarRequestMileageUnitEnum {
  @JsonValue(r'km')
  km(r'km'),
  @JsonValue(r'mi')
  mi(r'mi');

  const CreateCarRequestMileageUnitEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CreateCarRequestPriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const CreateCarRequestPriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CreateCarRequestTransmissionEnum {
  @JsonValue(r'MANUAL')
  MANUAL(r'MANUAL'),
  @JsonValue(r'AUTOMATIC')
  AUTOMATIC(r'AUTOMATIC'),
  @JsonValue(r'SEMI_AUTOMATIC')
  SEMI_AUTOMATIC(r'SEMI_AUTOMATIC'),
  @JsonValue(r'CVT')
  CVT(r'CVT');

  const CreateCarRequestTransmissionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CreateCarRequestTransportCostCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const CreateCarRequestTransportCostCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
