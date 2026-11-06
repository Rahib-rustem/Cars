// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'car_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$CarResponseCWProxy {
  CarResponse availableByOrder(bool? availableByOrder);

  CarResponse bakuDeliveryPrice(num? bakuDeliveryPrice);

  CarResponse bakuDeliveryPriceCurrency(
    CarResponseBakuDeliveryPriceCurrencyEnum? bakuDeliveryPriceCurrency,
  );

  CarResponse barterPossible(bool? barterPossible);

  CarResponse batteryCapacity(num? batteryCapacity);

  CarResponse bodyType(String? bodyType);

  CarResponse bumpedAt(DateTime? bumpedAt);

  CarResponse color(String? color);

  CarResponse condition(CarResponseConditionEnum? condition);

  CarResponse contactEmail(String? contactEmail);

  CarResponse contactName(String? contactName);

  CarResponse contactPhone(String? contactPhone);

  CarResponse country(String? country);

  CarResponse createdAt(DateTime? createdAt);

  CarResponse createdByName(String? createdByName);

  CarResponse creditAvailable(bool? creditAvailable);

  CarResponse creditRate(num? creditRate);

  CarResponse customsDutyBreakdown(List<DutyLineItem>? customsDutyBreakdown);

  CarResponse customsDutyCalculatedAt(DateTime? customsDutyCalculatedAt);

  CarResponse customsDutyEstimate(num? customsDutyEstimate);

  CarResponse customsIncluded(bool? customsIncluded);

  CarResponse customsOrigin(CarResponseCustomsOriginEnum? customsOrigin);

  CarResponse dealerAddress(String? dealerAddress);

  CarResponse dealerId(int? dealerId);

  CarResponse dealerLogoUrl(String? dealerLogoUrl);

  CarResponse dealerName(String? dealerName);

  CarResponse dealerOfficialRepresentative(bool? dealerOfficialRepresentative);

  CarResponse dealerPhone(String? dealerPhone);

  CarResponse dealerSlug(String? dealerSlug);

  CarResponse dealerVerified(bool? dealerVerified);

  CarResponse description(String? description);

  CarResponse doors(int? doors);

  CarResponse drivetrain(String? drivetrain);

  CarResponse engineSize(int? engineSize);

  CarResponse estimatedFairPrice(num? estimatedFairPrice);

  CarResponse extraCodes(List<String>? extraCodes);

  CarResponse extras(List<String>? extras);

  CarResponse forParts(bool? forParts);

  CarResponse fuelType(CarResponseFuelTypeEnum? fuelType);

  CarResponse generationId(String? generationId);

  CarResponse generationName(String? generationName);

  CarResponse hasHit(bool? hasHit);

  CarResponse hasShowroom(bool? hasShowroom);

  CarResponse horsepower(int? horsepower);

  CarResponse id(int? id);

  CarResponse isOfficial(bool? isOfficial);

  CarResponse location(String? location);

  CarResponse make(String? make);

  CarResponse makeId(String? makeId);

  CarResponse marketId(String? marketId);

  CarResponse marketName(String? marketName);

  CarResponse marketPrice(MarketPrice? marketPrice);

  CarResponse media(List<MediaItem>? media);

  CarResponse mileage(int? mileage);

  CarResponse mileageUnit(CarResponseMileageUnitEnum? mileageUnit);

  CarResponse model(String? model);

  CarResponse modelId(String? modelId);

  CarResponse modificationId(String? modificationId);

  CarResponse modificationName(String? modificationName);

  CarResponse ownerActiveListingCount(int? ownerActiveListingCount);

  CarResponse ownerCreatedAt(DateTime? ownerCreatedAt);

  CarResponse ownerId(int? ownerId);

  CarResponse ownerName(String? ownerName);

  CarResponse ownerPhone(String? ownerPhone);

  CarResponse painted(bool? painted);

  CarResponse price(num? price);

  CarResponse priceBadge(CarResponsePriceBadgeEnum? priceBadge);

  CarResponse priceCurrency(CarResponsePriceCurrencyEnum? priceCurrency);

  CarResponse primaryImageUrl(String? primaryImageUrl);

  CarResponse rejectionReason(String? rejectionReason);

  CarResponse seats(int? seats);

  CarResponse slug(String? slug);

  CarResponse stats30d(StatsTotals? stats30d);

  CarResponse status(CarResponseStatusEnum? status);

  CarResponse transmission(CarResponseTransmissionEnum? transmission);

  CarResponse transportIncluded(bool? transportIncluded);

  CarResponse viewCount(int? viewCount);

  CarResponse vin(String? vin);

  CarResponse vinVerified(bool? vinVerified);

  CarResponse year(int? year);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CarResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CarResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  CarResponse call({
    bool? availableByOrder,
    num? bakuDeliveryPrice,
    CarResponseBakuDeliveryPriceCurrencyEnum? bakuDeliveryPriceCurrency,
    bool? barterPossible,
    num? batteryCapacity,
    String? bodyType,
    DateTime? bumpedAt,
    String? color,
    CarResponseConditionEnum? condition,
    String? contactEmail,
    String? contactName,
    String? contactPhone,
    String? country,
    DateTime? createdAt,
    String? createdByName,
    bool? creditAvailable,
    num? creditRate,
    List<DutyLineItem>? customsDutyBreakdown,
    DateTime? customsDutyCalculatedAt,
    num? customsDutyEstimate,
    bool? customsIncluded,
    CarResponseCustomsOriginEnum? customsOrigin,
    String? dealerAddress,
    int? dealerId,
    String? dealerLogoUrl,
    String? dealerName,
    bool? dealerOfficialRepresentative,
    String? dealerPhone,
    String? dealerSlug,
    bool? dealerVerified,
    String? description,
    int? doors,
    String? drivetrain,
    int? engineSize,
    num? estimatedFairPrice,
    List<String>? extraCodes,
    List<String>? extras,
    bool? forParts,
    CarResponseFuelTypeEnum? fuelType,
    String? generationId,
    String? generationName,
    bool? hasHit,
    bool? hasShowroom,
    int? horsepower,
    int? id,
    bool? isOfficial,
    String? location,
    String? make,
    String? makeId,
    String? marketId,
    String? marketName,
    MarketPrice? marketPrice,
    List<MediaItem>? media,
    int? mileage,
    CarResponseMileageUnitEnum? mileageUnit,
    String? model,
    String? modelId,
    String? modificationId,
    String? modificationName,
    int? ownerActiveListingCount,
    DateTime? ownerCreatedAt,
    int? ownerId,
    String? ownerName,
    String? ownerPhone,
    bool? painted,
    num? price,
    CarResponsePriceBadgeEnum? priceBadge,
    CarResponsePriceCurrencyEnum? priceCurrency,
    String? primaryImageUrl,
    String? rejectionReason,
    int? seats,
    String? slug,
    StatsTotals? stats30d,
    CarResponseStatusEnum? status,
    CarResponseTransmissionEnum? transmission,
    bool? transportIncluded,
    int? viewCount,
    String? vin,
    bool? vinVerified,
    int? year,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfCarResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfCarResponse.copyWith.fieldName(...)`
class _$CarResponseCWProxyImpl implements _$CarResponseCWProxy {
  const _$CarResponseCWProxyImpl(this._value);

  final CarResponse _value;

  @override
  CarResponse availableByOrder(bool? availableByOrder) =>
      this(availableByOrder: availableByOrder);

  @override
  CarResponse bakuDeliveryPrice(num? bakuDeliveryPrice) =>
      this(bakuDeliveryPrice: bakuDeliveryPrice);

  @override
  CarResponse bakuDeliveryPriceCurrency(
    CarResponseBakuDeliveryPriceCurrencyEnum? bakuDeliveryPriceCurrency,
  ) => this(bakuDeliveryPriceCurrency: bakuDeliveryPriceCurrency);

  @override
  CarResponse barterPossible(bool? barterPossible) =>
      this(barterPossible: barterPossible);

  @override
  CarResponse batteryCapacity(num? batteryCapacity) =>
      this(batteryCapacity: batteryCapacity);

  @override
  CarResponse bodyType(String? bodyType) => this(bodyType: bodyType);

  @override
  CarResponse bumpedAt(DateTime? bumpedAt) => this(bumpedAt: bumpedAt);

  @override
  CarResponse color(String? color) => this(color: color);

  @override
  CarResponse condition(CarResponseConditionEnum? condition) =>
      this(condition: condition);

  @override
  CarResponse contactEmail(String? contactEmail) =>
      this(contactEmail: contactEmail);

  @override
  CarResponse contactName(String? contactName) =>
      this(contactName: contactName);

  @override
  CarResponse contactPhone(String? contactPhone) =>
      this(contactPhone: contactPhone);

  @override
  CarResponse country(String? country) => this(country: country);

  @override
  CarResponse createdAt(DateTime? createdAt) => this(createdAt: createdAt);

  @override
  CarResponse createdByName(String? createdByName) =>
      this(createdByName: createdByName);

  @override
  CarResponse creditAvailable(bool? creditAvailable) =>
      this(creditAvailable: creditAvailable);

  @override
  CarResponse creditRate(num? creditRate) => this(creditRate: creditRate);

  @override
  CarResponse customsDutyBreakdown(List<DutyLineItem>? customsDutyBreakdown) =>
      this(customsDutyBreakdown: customsDutyBreakdown);

  @override
  CarResponse customsDutyCalculatedAt(DateTime? customsDutyCalculatedAt) =>
      this(customsDutyCalculatedAt: customsDutyCalculatedAt);

  @override
  CarResponse customsDutyEstimate(num? customsDutyEstimate) =>
      this(customsDutyEstimate: customsDutyEstimate);

  @override
  CarResponse customsIncluded(bool? customsIncluded) =>
      this(customsIncluded: customsIncluded);

  @override
  CarResponse customsOrigin(CarResponseCustomsOriginEnum? customsOrigin) =>
      this(customsOrigin: customsOrigin);

  @override
  CarResponse dealerAddress(String? dealerAddress) =>
      this(dealerAddress: dealerAddress);

  @override
  CarResponse dealerId(int? dealerId) => this(dealerId: dealerId);

  @override
  CarResponse dealerLogoUrl(String? dealerLogoUrl) =>
      this(dealerLogoUrl: dealerLogoUrl);

  @override
  CarResponse dealerName(String? dealerName) => this(dealerName: dealerName);

  @override
  CarResponse dealerOfficialRepresentative(
    bool? dealerOfficialRepresentative,
  ) => this(dealerOfficialRepresentative: dealerOfficialRepresentative);

  @override
  CarResponse dealerPhone(String? dealerPhone) =>
      this(dealerPhone: dealerPhone);

  @override
  CarResponse dealerSlug(String? dealerSlug) => this(dealerSlug: dealerSlug);

  @override
  CarResponse dealerVerified(bool? dealerVerified) =>
      this(dealerVerified: dealerVerified);

  @override
  CarResponse description(String? description) =>
      this(description: description);

  @override
  CarResponse doors(int? doors) => this(doors: doors);

  @override
  CarResponse drivetrain(String? drivetrain) => this(drivetrain: drivetrain);

  @override
  CarResponse engineSize(int? engineSize) => this(engineSize: engineSize);

  @override
  CarResponse estimatedFairPrice(num? estimatedFairPrice) =>
      this(estimatedFairPrice: estimatedFairPrice);

  @override
  CarResponse extraCodes(List<String>? extraCodes) =>
      this(extraCodes: extraCodes);

  @override
  CarResponse extras(List<String>? extras) => this(extras: extras);

  @override
  CarResponse forParts(bool? forParts) => this(forParts: forParts);

  @override
  CarResponse fuelType(CarResponseFuelTypeEnum? fuelType) =>
      this(fuelType: fuelType);

  @override
  CarResponse generationId(String? generationId) =>
      this(generationId: generationId);

  @override
  CarResponse generationName(String? generationName) =>
      this(generationName: generationName);

  @override
  CarResponse hasHit(bool? hasHit) => this(hasHit: hasHit);

  @override
  CarResponse hasShowroom(bool? hasShowroom) => this(hasShowroom: hasShowroom);

  @override
  CarResponse horsepower(int? horsepower) => this(horsepower: horsepower);

  @override
  CarResponse id(int? id) => this(id: id);

  @override
  CarResponse isOfficial(bool? isOfficial) => this(isOfficial: isOfficial);

  @override
  CarResponse location(String? location) => this(location: location);

  @override
  CarResponse make(String? make) => this(make: make);

  @override
  CarResponse makeId(String? makeId) => this(makeId: makeId);

  @override
  CarResponse marketId(String? marketId) => this(marketId: marketId);

  @override
  CarResponse marketName(String? marketName) => this(marketName: marketName);

  @override
  CarResponse marketPrice(MarketPrice? marketPrice) =>
      this(marketPrice: marketPrice);

  @override
  CarResponse media(List<MediaItem>? media) => this(media: media);

  @override
  CarResponse mileage(int? mileage) => this(mileage: mileage);

  @override
  CarResponse mileageUnit(CarResponseMileageUnitEnum? mileageUnit) =>
      this(mileageUnit: mileageUnit);

  @override
  CarResponse model(String? model) => this(model: model);

  @override
  CarResponse modelId(String? modelId) => this(modelId: modelId);

  @override
  CarResponse modificationId(String? modificationId) =>
      this(modificationId: modificationId);

  @override
  CarResponse modificationName(String? modificationName) =>
      this(modificationName: modificationName);

  @override
  CarResponse ownerActiveListingCount(int? ownerActiveListingCount) =>
      this(ownerActiveListingCount: ownerActiveListingCount);

  @override
  CarResponse ownerCreatedAt(DateTime? ownerCreatedAt) =>
      this(ownerCreatedAt: ownerCreatedAt);

  @override
  CarResponse ownerId(int? ownerId) => this(ownerId: ownerId);

  @override
  CarResponse ownerName(String? ownerName) => this(ownerName: ownerName);

  @override
  CarResponse ownerPhone(String? ownerPhone) => this(ownerPhone: ownerPhone);

  @override
  CarResponse painted(bool? painted) => this(painted: painted);

  @override
  CarResponse price(num? price) => this(price: price);

  @override
  CarResponse priceBadge(CarResponsePriceBadgeEnum? priceBadge) =>
      this(priceBadge: priceBadge);

  @override
  CarResponse priceCurrency(CarResponsePriceCurrencyEnum? priceCurrency) =>
      this(priceCurrency: priceCurrency);

  @override
  CarResponse primaryImageUrl(String? primaryImageUrl) =>
      this(primaryImageUrl: primaryImageUrl);

  @override
  CarResponse rejectionReason(String? rejectionReason) =>
      this(rejectionReason: rejectionReason);

  @override
  CarResponse seats(int? seats) => this(seats: seats);

  @override
  CarResponse slug(String? slug) => this(slug: slug);

  @override
  CarResponse stats30d(StatsTotals? stats30d) => this(stats30d: stats30d);

  @override
  CarResponse status(CarResponseStatusEnum? status) => this(status: status);

  @override
  CarResponse transmission(CarResponseTransmissionEnum? transmission) =>
      this(transmission: transmission);

  @override
  CarResponse transportIncluded(bool? transportIncluded) =>
      this(transportIncluded: transportIncluded);

  @override
  CarResponse viewCount(int? viewCount) => this(viewCount: viewCount);

  @override
  CarResponse vin(String? vin) => this(vin: vin);

  @override
  CarResponse vinVerified(bool? vinVerified) => this(vinVerified: vinVerified);

  @override
  CarResponse year(int? year) => this(year: year);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CarResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CarResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  CarResponse call({
    Object? availableByOrder = const $CopyWithPlaceholder(),
    Object? bakuDeliveryPrice = const $CopyWithPlaceholder(),
    Object? bakuDeliveryPriceCurrency = const $CopyWithPlaceholder(),
    Object? barterPossible = const $CopyWithPlaceholder(),
    Object? batteryCapacity = const $CopyWithPlaceholder(),
    Object? bodyType = const $CopyWithPlaceholder(),
    Object? bumpedAt = const $CopyWithPlaceholder(),
    Object? color = const $CopyWithPlaceholder(),
    Object? condition = const $CopyWithPlaceholder(),
    Object? contactEmail = const $CopyWithPlaceholder(),
    Object? contactName = const $CopyWithPlaceholder(),
    Object? contactPhone = const $CopyWithPlaceholder(),
    Object? country = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? createdByName = const $CopyWithPlaceholder(),
    Object? creditAvailable = const $CopyWithPlaceholder(),
    Object? creditRate = const $CopyWithPlaceholder(),
    Object? customsDutyBreakdown = const $CopyWithPlaceholder(),
    Object? customsDutyCalculatedAt = const $CopyWithPlaceholder(),
    Object? customsDutyEstimate = const $CopyWithPlaceholder(),
    Object? customsIncluded = const $CopyWithPlaceholder(),
    Object? customsOrigin = const $CopyWithPlaceholder(),
    Object? dealerAddress = const $CopyWithPlaceholder(),
    Object? dealerId = const $CopyWithPlaceholder(),
    Object? dealerLogoUrl = const $CopyWithPlaceholder(),
    Object? dealerName = const $CopyWithPlaceholder(),
    Object? dealerOfficialRepresentative = const $CopyWithPlaceholder(),
    Object? dealerPhone = const $CopyWithPlaceholder(),
    Object? dealerSlug = const $CopyWithPlaceholder(),
    Object? dealerVerified = const $CopyWithPlaceholder(),
    Object? description = const $CopyWithPlaceholder(),
    Object? doors = const $CopyWithPlaceholder(),
    Object? drivetrain = const $CopyWithPlaceholder(),
    Object? engineSize = const $CopyWithPlaceholder(),
    Object? estimatedFairPrice = const $CopyWithPlaceholder(),
    Object? extraCodes = const $CopyWithPlaceholder(),
    Object? extras = const $CopyWithPlaceholder(),
    Object? forParts = const $CopyWithPlaceholder(),
    Object? fuelType = const $CopyWithPlaceholder(),
    Object? generationId = const $CopyWithPlaceholder(),
    Object? generationName = const $CopyWithPlaceholder(),
    Object? hasHit = const $CopyWithPlaceholder(),
    Object? hasShowroom = const $CopyWithPlaceholder(),
    Object? horsepower = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? isOfficial = const $CopyWithPlaceholder(),
    Object? location = const $CopyWithPlaceholder(),
    Object? make = const $CopyWithPlaceholder(),
    Object? makeId = const $CopyWithPlaceholder(),
    Object? marketId = const $CopyWithPlaceholder(),
    Object? marketName = const $CopyWithPlaceholder(),
    Object? marketPrice = const $CopyWithPlaceholder(),
    Object? media = const $CopyWithPlaceholder(),
    Object? mileage = const $CopyWithPlaceholder(),
    Object? mileageUnit = const $CopyWithPlaceholder(),
    Object? model = const $CopyWithPlaceholder(),
    Object? modelId = const $CopyWithPlaceholder(),
    Object? modificationId = const $CopyWithPlaceholder(),
    Object? modificationName = const $CopyWithPlaceholder(),
    Object? ownerActiveListingCount = const $CopyWithPlaceholder(),
    Object? ownerCreatedAt = const $CopyWithPlaceholder(),
    Object? ownerId = const $CopyWithPlaceholder(),
    Object? ownerName = const $CopyWithPlaceholder(),
    Object? ownerPhone = const $CopyWithPlaceholder(),
    Object? painted = const $CopyWithPlaceholder(),
    Object? price = const $CopyWithPlaceholder(),
    Object? priceBadge = const $CopyWithPlaceholder(),
    Object? priceCurrency = const $CopyWithPlaceholder(),
    Object? primaryImageUrl = const $CopyWithPlaceholder(),
    Object? rejectionReason = const $CopyWithPlaceholder(),
    Object? seats = const $CopyWithPlaceholder(),
    Object? slug = const $CopyWithPlaceholder(),
    Object? stats30d = const $CopyWithPlaceholder(),
    Object? status = const $CopyWithPlaceholder(),
    Object? transmission = const $CopyWithPlaceholder(),
    Object? transportIncluded = const $CopyWithPlaceholder(),
    Object? viewCount = const $CopyWithPlaceholder(),
    Object? vin = const $CopyWithPlaceholder(),
    Object? vinVerified = const $CopyWithPlaceholder(),
    Object? year = const $CopyWithPlaceholder(),
  }) {
    return CarResponse(
      availableByOrder: availableByOrder == const $CopyWithPlaceholder()
          ? _value.availableByOrder
          // ignore: cast_nullable_to_non_nullable
          : availableByOrder as bool?,
      bakuDeliveryPrice: bakuDeliveryPrice == const $CopyWithPlaceholder()
          ? _value.bakuDeliveryPrice
          // ignore: cast_nullable_to_non_nullable
          : bakuDeliveryPrice as num?,
      bakuDeliveryPriceCurrency:
          bakuDeliveryPriceCurrency == const $CopyWithPlaceholder()
          ? _value.bakuDeliveryPriceCurrency
          // ignore: cast_nullable_to_non_nullable
          : bakuDeliveryPriceCurrency
                as CarResponseBakuDeliveryPriceCurrencyEnum?,
      barterPossible: barterPossible == const $CopyWithPlaceholder()
          ? _value.barterPossible
          // ignore: cast_nullable_to_non_nullable
          : barterPossible as bool?,
      batteryCapacity: batteryCapacity == const $CopyWithPlaceholder()
          ? _value.batteryCapacity
          // ignore: cast_nullable_to_non_nullable
          : batteryCapacity as num?,
      bodyType: bodyType == const $CopyWithPlaceholder()
          ? _value.bodyType
          // ignore: cast_nullable_to_non_nullable
          : bodyType as String?,
      bumpedAt: bumpedAt == const $CopyWithPlaceholder()
          ? _value.bumpedAt
          // ignore: cast_nullable_to_non_nullable
          : bumpedAt as DateTime?,
      color: color == const $CopyWithPlaceholder()
          ? _value.color
          // ignore: cast_nullable_to_non_nullable
          : color as String?,
      condition: condition == const $CopyWithPlaceholder()
          ? _value.condition
          // ignore: cast_nullable_to_non_nullable
          : condition as CarResponseConditionEnum?,
      contactEmail: contactEmail == const $CopyWithPlaceholder()
          ? _value.contactEmail
          // ignore: cast_nullable_to_non_nullable
          : contactEmail as String?,
      contactName: contactName == const $CopyWithPlaceholder()
          ? _value.contactName
          // ignore: cast_nullable_to_non_nullable
          : contactName as String?,
      contactPhone: contactPhone == const $CopyWithPlaceholder()
          ? _value.contactPhone
          // ignore: cast_nullable_to_non_nullable
          : contactPhone as String?,
      country: country == const $CopyWithPlaceholder()
          ? _value.country
          // ignore: cast_nullable_to_non_nullable
          : country as String?,
      createdAt: createdAt == const $CopyWithPlaceholder()
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime?,
      createdByName: createdByName == const $CopyWithPlaceholder()
          ? _value.createdByName
          // ignore: cast_nullable_to_non_nullable
          : createdByName as String?,
      creditAvailable: creditAvailable == const $CopyWithPlaceholder()
          ? _value.creditAvailable
          // ignore: cast_nullable_to_non_nullable
          : creditAvailable as bool?,
      creditRate: creditRate == const $CopyWithPlaceholder()
          ? _value.creditRate
          // ignore: cast_nullable_to_non_nullable
          : creditRate as num?,
      customsDutyBreakdown: customsDutyBreakdown == const $CopyWithPlaceholder()
          ? _value.customsDutyBreakdown
          // ignore: cast_nullable_to_non_nullable
          : customsDutyBreakdown as List<DutyLineItem>?,
      customsDutyCalculatedAt:
          customsDutyCalculatedAt == const $CopyWithPlaceholder()
          ? _value.customsDutyCalculatedAt
          // ignore: cast_nullable_to_non_nullable
          : customsDutyCalculatedAt as DateTime?,
      customsDutyEstimate: customsDutyEstimate == const $CopyWithPlaceholder()
          ? _value.customsDutyEstimate
          // ignore: cast_nullable_to_non_nullable
          : customsDutyEstimate as num?,
      customsIncluded: customsIncluded == const $CopyWithPlaceholder()
          ? _value.customsIncluded
          // ignore: cast_nullable_to_non_nullable
          : customsIncluded as bool?,
      customsOrigin: customsOrigin == const $CopyWithPlaceholder()
          ? _value.customsOrigin
          // ignore: cast_nullable_to_non_nullable
          : customsOrigin as CarResponseCustomsOriginEnum?,
      dealerAddress: dealerAddress == const $CopyWithPlaceholder()
          ? _value.dealerAddress
          // ignore: cast_nullable_to_non_nullable
          : dealerAddress as String?,
      dealerId: dealerId == const $CopyWithPlaceholder()
          ? _value.dealerId
          // ignore: cast_nullable_to_non_nullable
          : dealerId as int?,
      dealerLogoUrl: dealerLogoUrl == const $CopyWithPlaceholder()
          ? _value.dealerLogoUrl
          // ignore: cast_nullable_to_non_nullable
          : dealerLogoUrl as String?,
      dealerName: dealerName == const $CopyWithPlaceholder()
          ? _value.dealerName
          // ignore: cast_nullable_to_non_nullable
          : dealerName as String?,
      dealerOfficialRepresentative:
          dealerOfficialRepresentative == const $CopyWithPlaceholder()
          ? _value.dealerOfficialRepresentative
          // ignore: cast_nullable_to_non_nullable
          : dealerOfficialRepresentative as bool?,
      dealerPhone: dealerPhone == const $CopyWithPlaceholder()
          ? _value.dealerPhone
          // ignore: cast_nullable_to_non_nullable
          : dealerPhone as String?,
      dealerSlug: dealerSlug == const $CopyWithPlaceholder()
          ? _value.dealerSlug
          // ignore: cast_nullable_to_non_nullable
          : dealerSlug as String?,
      dealerVerified: dealerVerified == const $CopyWithPlaceholder()
          ? _value.dealerVerified
          // ignore: cast_nullable_to_non_nullable
          : dealerVerified as bool?,
      description: description == const $CopyWithPlaceholder()
          ? _value.description
          // ignore: cast_nullable_to_non_nullable
          : description as String?,
      doors: doors == const $CopyWithPlaceholder()
          ? _value.doors
          // ignore: cast_nullable_to_non_nullable
          : doors as int?,
      drivetrain: drivetrain == const $CopyWithPlaceholder()
          ? _value.drivetrain
          // ignore: cast_nullable_to_non_nullable
          : drivetrain as String?,
      engineSize: engineSize == const $CopyWithPlaceholder()
          ? _value.engineSize
          // ignore: cast_nullable_to_non_nullable
          : engineSize as int?,
      estimatedFairPrice: estimatedFairPrice == const $CopyWithPlaceholder()
          ? _value.estimatedFairPrice
          // ignore: cast_nullable_to_non_nullable
          : estimatedFairPrice as num?,
      extraCodes: extraCodes == const $CopyWithPlaceholder()
          ? _value.extraCodes
          // ignore: cast_nullable_to_non_nullable
          : extraCodes as List<String>?,
      extras: extras == const $CopyWithPlaceholder()
          ? _value.extras
          // ignore: cast_nullable_to_non_nullable
          : extras as List<String>?,
      forParts: forParts == const $CopyWithPlaceholder()
          ? _value.forParts
          // ignore: cast_nullable_to_non_nullable
          : forParts as bool?,
      fuelType: fuelType == const $CopyWithPlaceholder()
          ? _value.fuelType
          // ignore: cast_nullable_to_non_nullable
          : fuelType as CarResponseFuelTypeEnum?,
      generationId: generationId == const $CopyWithPlaceholder()
          ? _value.generationId
          // ignore: cast_nullable_to_non_nullable
          : generationId as String?,
      generationName: generationName == const $CopyWithPlaceholder()
          ? _value.generationName
          // ignore: cast_nullable_to_non_nullable
          : generationName as String?,
      hasHit: hasHit == const $CopyWithPlaceholder()
          ? _value.hasHit
          // ignore: cast_nullable_to_non_nullable
          : hasHit as bool?,
      hasShowroom: hasShowroom == const $CopyWithPlaceholder()
          ? _value.hasShowroom
          // ignore: cast_nullable_to_non_nullable
          : hasShowroom as bool?,
      horsepower: horsepower == const $CopyWithPlaceholder()
          ? _value.horsepower
          // ignore: cast_nullable_to_non_nullable
          : horsepower as int?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      isOfficial: isOfficial == const $CopyWithPlaceholder()
          ? _value.isOfficial
          // ignore: cast_nullable_to_non_nullable
          : isOfficial as bool?,
      location: location == const $CopyWithPlaceholder()
          ? _value.location
          // ignore: cast_nullable_to_non_nullable
          : location as String?,
      make: make == const $CopyWithPlaceholder()
          ? _value.make
          // ignore: cast_nullable_to_non_nullable
          : make as String?,
      makeId: makeId == const $CopyWithPlaceholder()
          ? _value.makeId
          // ignore: cast_nullable_to_non_nullable
          : makeId as String?,
      marketId: marketId == const $CopyWithPlaceholder()
          ? _value.marketId
          // ignore: cast_nullable_to_non_nullable
          : marketId as String?,
      marketName: marketName == const $CopyWithPlaceholder()
          ? _value.marketName
          // ignore: cast_nullable_to_non_nullable
          : marketName as String?,
      marketPrice: marketPrice == const $CopyWithPlaceholder()
          ? _value.marketPrice
          // ignore: cast_nullable_to_non_nullable
          : marketPrice as MarketPrice?,
      media: media == const $CopyWithPlaceholder()
          ? _value.media
          // ignore: cast_nullable_to_non_nullable
          : media as List<MediaItem>?,
      mileage: mileage == const $CopyWithPlaceholder()
          ? _value.mileage
          // ignore: cast_nullable_to_non_nullable
          : mileage as int?,
      mileageUnit: mileageUnit == const $CopyWithPlaceholder()
          ? _value.mileageUnit
          // ignore: cast_nullable_to_non_nullable
          : mileageUnit as CarResponseMileageUnitEnum?,
      model: model == const $CopyWithPlaceholder()
          ? _value.model
          // ignore: cast_nullable_to_non_nullable
          : model as String?,
      modelId: modelId == const $CopyWithPlaceholder()
          ? _value.modelId
          // ignore: cast_nullable_to_non_nullable
          : modelId as String?,
      modificationId: modificationId == const $CopyWithPlaceholder()
          ? _value.modificationId
          // ignore: cast_nullable_to_non_nullable
          : modificationId as String?,
      modificationName: modificationName == const $CopyWithPlaceholder()
          ? _value.modificationName
          // ignore: cast_nullable_to_non_nullable
          : modificationName as String?,
      ownerActiveListingCount:
          ownerActiveListingCount == const $CopyWithPlaceholder()
          ? _value.ownerActiveListingCount
          // ignore: cast_nullable_to_non_nullable
          : ownerActiveListingCount as int?,
      ownerCreatedAt: ownerCreatedAt == const $CopyWithPlaceholder()
          ? _value.ownerCreatedAt
          // ignore: cast_nullable_to_non_nullable
          : ownerCreatedAt as DateTime?,
      ownerId: ownerId == const $CopyWithPlaceholder()
          ? _value.ownerId
          // ignore: cast_nullable_to_non_nullable
          : ownerId as int?,
      ownerName: ownerName == const $CopyWithPlaceholder()
          ? _value.ownerName
          // ignore: cast_nullable_to_non_nullable
          : ownerName as String?,
      ownerPhone: ownerPhone == const $CopyWithPlaceholder()
          ? _value.ownerPhone
          // ignore: cast_nullable_to_non_nullable
          : ownerPhone as String?,
      painted: painted == const $CopyWithPlaceholder()
          ? _value.painted
          // ignore: cast_nullable_to_non_nullable
          : painted as bool?,
      price: price == const $CopyWithPlaceholder()
          ? _value.price
          // ignore: cast_nullable_to_non_nullable
          : price as num?,
      priceBadge: priceBadge == const $CopyWithPlaceholder()
          ? _value.priceBadge
          // ignore: cast_nullable_to_non_nullable
          : priceBadge as CarResponsePriceBadgeEnum?,
      priceCurrency: priceCurrency == const $CopyWithPlaceholder()
          ? _value.priceCurrency
          // ignore: cast_nullable_to_non_nullable
          : priceCurrency as CarResponsePriceCurrencyEnum?,
      primaryImageUrl: primaryImageUrl == const $CopyWithPlaceholder()
          ? _value.primaryImageUrl
          // ignore: cast_nullable_to_non_nullable
          : primaryImageUrl as String?,
      rejectionReason: rejectionReason == const $CopyWithPlaceholder()
          ? _value.rejectionReason
          // ignore: cast_nullable_to_non_nullable
          : rejectionReason as String?,
      seats: seats == const $CopyWithPlaceholder()
          ? _value.seats
          // ignore: cast_nullable_to_non_nullable
          : seats as int?,
      slug: slug == const $CopyWithPlaceholder()
          ? _value.slug
          // ignore: cast_nullable_to_non_nullable
          : slug as String?,
      stats30d: stats30d == const $CopyWithPlaceholder()
          ? _value.stats30d
          // ignore: cast_nullable_to_non_nullable
          : stats30d as StatsTotals?,
      status: status == const $CopyWithPlaceholder()
          ? _value.status
          // ignore: cast_nullable_to_non_nullable
          : status as CarResponseStatusEnum?,
      transmission: transmission == const $CopyWithPlaceholder()
          ? _value.transmission
          // ignore: cast_nullable_to_non_nullable
          : transmission as CarResponseTransmissionEnum?,
      transportIncluded: transportIncluded == const $CopyWithPlaceholder()
          ? _value.transportIncluded
          // ignore: cast_nullable_to_non_nullable
          : transportIncluded as bool?,
      viewCount: viewCount == const $CopyWithPlaceholder()
          ? _value.viewCount
          // ignore: cast_nullable_to_non_nullable
          : viewCount as int?,
      vin: vin == const $CopyWithPlaceholder()
          ? _value.vin
          // ignore: cast_nullable_to_non_nullable
          : vin as String?,
      vinVerified: vinVerified == const $CopyWithPlaceholder()
          ? _value.vinVerified
          // ignore: cast_nullable_to_non_nullable
          : vinVerified as bool?,
      year: year == const $CopyWithPlaceholder()
          ? _value.year
          // ignore: cast_nullable_to_non_nullable
          : year as int?,
    );
  }
}

extension $CarResponseCopyWith on CarResponse {
  /// Returns a callable class that can be used as follows: `instanceOfCarResponse.copyWith(...)` or like so:`instanceOfCarResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$CarResponseCWProxy get copyWith => _$CarResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CarResponse _$CarResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CarResponse', json, ($checkedConvert) {
  final val = CarResponse(
    availableByOrder: $checkedConvert('availableByOrder', (v) => v as bool?),
    bakuDeliveryPrice: $checkedConvert('bakuDeliveryPrice', (v) => v as num?),
    bakuDeliveryPriceCurrency: $checkedConvert(
      'bakuDeliveryPriceCurrency',
      (v) => $enumDecodeNullable(
        _$CarResponseBakuDeliveryPriceCurrencyEnumEnumMap,
        v,
      ),
    ),
    barterPossible: $checkedConvert('barterPossible', (v) => v as bool?),
    batteryCapacity: $checkedConvert('batteryCapacity', (v) => v as num?),
    bodyType: $checkedConvert('bodyType', (v) => v as String?),
    bumpedAt: $checkedConvert(
      'bumpedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    color: $checkedConvert('color', (v) => v as String?),
    condition: $checkedConvert(
      'condition',
      (v) => $enumDecodeNullable(_$CarResponseConditionEnumEnumMap, v),
    ),
    contactEmail: $checkedConvert('contactEmail', (v) => v as String?),
    contactName: $checkedConvert('contactName', (v) => v as String?),
    contactPhone: $checkedConvert('contactPhone', (v) => v as String?),
    country: $checkedConvert('country', (v) => v as String?),
    createdAt: $checkedConvert(
      'createdAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdByName: $checkedConvert('createdByName', (v) => v as String?),
    creditAvailable: $checkedConvert('creditAvailable', (v) => v as bool?),
    creditRate: $checkedConvert('creditRate', (v) => v as num?),
    customsDutyBreakdown: $checkedConvert(
      'customsDutyBreakdown',
      (v) => (v as List<dynamic>?)
          ?.map((e) => DutyLineItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    customsDutyCalculatedAt: $checkedConvert(
      'customsDutyCalculatedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    customsDutyEstimate: $checkedConvert(
      'customsDutyEstimate',
      (v) => v as num?,
    ),
    customsIncluded: $checkedConvert('customsIncluded', (v) => v as bool?),
    customsOrigin: $checkedConvert(
      'customsOrigin',
      (v) => $enumDecodeNullable(_$CarResponseCustomsOriginEnumEnumMap, v),
    ),
    dealerAddress: $checkedConvert('dealerAddress', (v) => v as String?),
    dealerId: $checkedConvert('dealerId', (v) => (v as num?)?.toInt()),
    dealerLogoUrl: $checkedConvert('dealerLogoUrl', (v) => v as String?),
    dealerName: $checkedConvert('dealerName', (v) => v as String?),
    dealerOfficialRepresentative: $checkedConvert(
      'dealerOfficialRepresentative',
      (v) => v as bool?,
    ),
    dealerPhone: $checkedConvert('dealerPhone', (v) => v as String?),
    dealerSlug: $checkedConvert('dealerSlug', (v) => v as String?),
    dealerVerified: $checkedConvert('dealerVerified', (v) => v as bool?),
    description: $checkedConvert('description', (v) => v as String?),
    doors: $checkedConvert('doors', (v) => (v as num?)?.toInt()),
    drivetrain: $checkedConvert('drivetrain', (v) => v as String?),
    engineSize: $checkedConvert('engineSize', (v) => (v as num?)?.toInt()),
    estimatedFairPrice: $checkedConvert('estimatedFairPrice', (v) => v as num?),
    extraCodes: $checkedConvert(
      'extraCodes',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    extras: $checkedConvert(
      'extras',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    forParts: $checkedConvert('forParts', (v) => v as bool?),
    fuelType: $checkedConvert(
      'fuelType',
      (v) => $enumDecodeNullable(_$CarResponseFuelTypeEnumEnumMap, v),
    ),
    generationId: $checkedConvert('generationId', (v) => v as String?),
    generationName: $checkedConvert('generationName', (v) => v as String?),
    hasHit: $checkedConvert('hasHit', (v) => v as bool?),
    hasShowroom: $checkedConvert('hasShowroom', (v) => v as bool?),
    horsepower: $checkedConvert('horsepower', (v) => (v as num?)?.toInt()),
    id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
    isOfficial: $checkedConvert('isOfficial', (v) => v as bool?),
    location: $checkedConvert('location', (v) => v as String?),
    make: $checkedConvert('make', (v) => v as String?),
    makeId: $checkedConvert('makeId', (v) => v as String?),
    marketId: $checkedConvert('marketId', (v) => v as String?),
    marketName: $checkedConvert('marketName', (v) => v as String?),
    marketPrice: $checkedConvert(
      'marketPrice',
      (v) => v == null ? null : MarketPrice.fromJson(v as Map<String, dynamic>),
    ),
    media: $checkedConvert(
      'media',
      (v) => (v as List<dynamic>?)
          ?.map((e) => MediaItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    mileage: $checkedConvert('mileage', (v) => (v as num?)?.toInt()),
    mileageUnit: $checkedConvert(
      'mileageUnit',
      (v) => $enumDecodeNullable(_$CarResponseMileageUnitEnumEnumMap, v),
    ),
    model: $checkedConvert('model', (v) => v as String?),
    modelId: $checkedConvert('modelId', (v) => v as String?),
    modificationId: $checkedConvert('modificationId', (v) => v as String?),
    modificationName: $checkedConvert('modificationName', (v) => v as String?),
    ownerActiveListingCount: $checkedConvert(
      'ownerActiveListingCount',
      (v) => (v as num?)?.toInt(),
    ),
    ownerCreatedAt: $checkedConvert(
      'ownerCreatedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    ownerId: $checkedConvert('ownerId', (v) => (v as num?)?.toInt()),
    ownerName: $checkedConvert('ownerName', (v) => v as String?),
    ownerPhone: $checkedConvert('ownerPhone', (v) => v as String?),
    painted: $checkedConvert('painted', (v) => v as bool?),
    price: $checkedConvert('price', (v) => v as num?),
    priceBadge: $checkedConvert(
      'priceBadge',
      (v) => $enumDecodeNullable(_$CarResponsePriceBadgeEnumEnumMap, v),
    ),
    priceCurrency: $checkedConvert(
      'priceCurrency',
      (v) => $enumDecodeNullable(_$CarResponsePriceCurrencyEnumEnumMap, v),
    ),
    primaryImageUrl: $checkedConvert('primaryImageUrl', (v) => v as String?),
    rejectionReason: $checkedConvert('rejectionReason', (v) => v as String?),
    seats: $checkedConvert('seats', (v) => (v as num?)?.toInt()),
    slug: $checkedConvert('slug', (v) => v as String?),
    stats30d: $checkedConvert(
      'stats30d',
      (v) => v == null ? null : StatsTotals.fromJson(v as Map<String, dynamic>),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecodeNullable(_$CarResponseStatusEnumEnumMap, v),
    ),
    transmission: $checkedConvert(
      'transmission',
      (v) => $enumDecodeNullable(_$CarResponseTransmissionEnumEnumMap, v),
    ),
    transportIncluded: $checkedConvert('transportIncluded', (v) => v as bool?),
    viewCount: $checkedConvert('viewCount', (v) => (v as num?)?.toInt()),
    vin: $checkedConvert('vin', (v) => v as String?),
    vinVerified: $checkedConvert('vinVerified', (v) => v as bool?),
    year: $checkedConvert('year', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$CarResponseToJson(
  CarResponse instance,
) => <String, dynamic>{
  'availableByOrder': ?instance.availableByOrder,
  'bakuDeliveryPrice': ?instance.bakuDeliveryPrice,
  'bakuDeliveryPriceCurrency':
      ?_$CarResponseBakuDeliveryPriceCurrencyEnumEnumMap[instance
          .bakuDeliveryPriceCurrency],
  'barterPossible': ?instance.barterPossible,
  'batteryCapacity': ?instance.batteryCapacity,
  'bodyType': ?instance.bodyType,
  'bumpedAt': ?instance.bumpedAt?.toIso8601String(),
  'color': ?instance.color,
  'condition': ?_$CarResponseConditionEnumEnumMap[instance.condition],
  'contactEmail': ?instance.contactEmail,
  'contactName': ?instance.contactName,
  'contactPhone': ?instance.contactPhone,
  'country': ?instance.country,
  'createdAt': ?instance.createdAt?.toIso8601String(),
  'createdByName': ?instance.createdByName,
  'creditAvailable': ?instance.creditAvailable,
  'creditRate': ?instance.creditRate,
  'customsDutyBreakdown': ?instance.customsDutyBreakdown
      ?.map((e) => e.toJson())
      .toList(),
  'customsDutyCalculatedAt': ?instance.customsDutyCalculatedAt
      ?.toIso8601String(),
  'customsDutyEstimate': ?instance.customsDutyEstimate,
  'customsIncluded': ?instance.customsIncluded,
  'customsOrigin':
      ?_$CarResponseCustomsOriginEnumEnumMap[instance.customsOrigin],
  'dealerAddress': ?instance.dealerAddress,
  'dealerId': ?instance.dealerId,
  'dealerLogoUrl': ?instance.dealerLogoUrl,
  'dealerName': ?instance.dealerName,
  'dealerOfficialRepresentative': ?instance.dealerOfficialRepresentative,
  'dealerPhone': ?instance.dealerPhone,
  'dealerSlug': ?instance.dealerSlug,
  'dealerVerified': ?instance.dealerVerified,
  'description': ?instance.description,
  'doors': ?instance.doors,
  'drivetrain': ?instance.drivetrain,
  'engineSize': ?instance.engineSize,
  'estimatedFairPrice': ?instance.estimatedFairPrice,
  'extraCodes': ?instance.extraCodes,
  'extras': ?instance.extras,
  'forParts': ?instance.forParts,
  'fuelType': ?_$CarResponseFuelTypeEnumEnumMap[instance.fuelType],
  'generationId': ?instance.generationId,
  'generationName': ?instance.generationName,
  'hasHit': ?instance.hasHit,
  'hasShowroom': ?instance.hasShowroom,
  'horsepower': ?instance.horsepower,
  'id': ?instance.id,
  'isOfficial': ?instance.isOfficial,
  'location': ?instance.location,
  'make': ?instance.make,
  'makeId': ?instance.makeId,
  'marketId': ?instance.marketId,
  'marketName': ?instance.marketName,
  'marketPrice': ?instance.marketPrice?.toJson(),
  'media': ?instance.media?.map((e) => e.toJson()).toList(),
  'mileage': ?instance.mileage,
  'mileageUnit': ?_$CarResponseMileageUnitEnumEnumMap[instance.mileageUnit],
  'model': ?instance.model,
  'modelId': ?instance.modelId,
  'modificationId': ?instance.modificationId,
  'modificationName': ?instance.modificationName,
  'ownerActiveListingCount': ?instance.ownerActiveListingCount,
  'ownerCreatedAt': ?instance.ownerCreatedAt?.toIso8601String(),
  'ownerId': ?instance.ownerId,
  'ownerName': ?instance.ownerName,
  'ownerPhone': ?instance.ownerPhone,
  'painted': ?instance.painted,
  'price': ?instance.price,
  'priceBadge': ?_$CarResponsePriceBadgeEnumEnumMap[instance.priceBadge],
  'priceCurrency':
      ?_$CarResponsePriceCurrencyEnumEnumMap[instance.priceCurrency],
  'primaryImageUrl': ?instance.primaryImageUrl,
  'rejectionReason': ?instance.rejectionReason,
  'seats': ?instance.seats,
  'slug': ?instance.slug,
  'stats30d': ?instance.stats30d?.toJson(),
  'status': ?_$CarResponseStatusEnumEnumMap[instance.status],
  'transmission': ?_$CarResponseTransmissionEnumEnumMap[instance.transmission],
  'transportIncluded': ?instance.transportIncluded,
  'viewCount': ?instance.viewCount,
  'vin': ?instance.vin,
  'vinVerified': ?instance.vinVerified,
  'year': ?instance.year,
};

const _$CarResponseBakuDeliveryPriceCurrencyEnumEnumMap = {
  CarResponseBakuDeliveryPriceCurrencyEnum.AZN: 'AZN',
  CarResponseBakuDeliveryPriceCurrencyEnum.USD: 'USD',
  CarResponseBakuDeliveryPriceCurrencyEnum.EUR: 'EUR',
};

const _$CarResponseConditionEnumEnumMap = {
  CarResponseConditionEnum.NEW: 'NEW',
  CarResponseConditionEnum.USED: 'USED',
  CarResponseConditionEnum.CERTIFIED_PRE_OWNED: 'CERTIFIED_PRE_OWNED',
};

const _$CarResponseCustomsOriginEnumEnumMap = {
  CarResponseCustomsOriginEnum.OTHER: 'OTHER',
  CarResponseCustomsOriginEnum.FREE_TRADE: 'FREE_TRADE',
};

const _$CarResponseFuelTypeEnumEnumMap = {
  CarResponseFuelTypeEnum.GASOLINE: 'GASOLINE',
  CarResponseFuelTypeEnum.DIESEL: 'DIESEL',
  CarResponseFuelTypeEnum.ELECTRIC: 'ELECTRIC',
  CarResponseFuelTypeEnum.HYBRID: 'HYBRID',
  CarResponseFuelTypeEnum.PLUG_IN_HYBRID: 'PLUG_IN_HYBRID',
  CarResponseFuelTypeEnum.LPG: 'LPG',
  CarResponseFuelTypeEnum.CNG: 'CNG',
};

const _$CarResponseMileageUnitEnumEnumMap = {
  CarResponseMileageUnitEnum.km: 'km',
  CarResponseMileageUnitEnum.mi: 'mi',
};

const _$CarResponsePriceBadgeEnumEnumMap = {
  CarResponsePriceBadgeEnum.GREAT_DEAL: 'GREAT_DEAL',
  CarResponsePriceBadgeEnum.GOOD_PRICE: 'GOOD_PRICE',
  CarResponsePriceBadgeEnum.FAIR: 'FAIR',
  CarResponsePriceBadgeEnum.HIGH_PRICE: 'HIGH_PRICE',
  CarResponsePriceBadgeEnum.OVERPRICED: 'OVERPRICED',
  CarResponsePriceBadgeEnum.INSUFFICIENT_DATA: 'INSUFFICIENT_DATA',
};

const _$CarResponsePriceCurrencyEnumEnumMap = {
  CarResponsePriceCurrencyEnum.AZN: 'AZN',
  CarResponsePriceCurrencyEnum.USD: 'USD',
  CarResponsePriceCurrencyEnum.EUR: 'EUR',
};

const _$CarResponseStatusEnumEnumMap = {
  CarResponseStatusEnum.DRAFT: 'DRAFT',
  CarResponseStatusEnum.PENDING_REVIEW: 'PENDING_REVIEW',
  CarResponseStatusEnum.ACTIVE: 'ACTIVE',
  CarResponseStatusEnum.SOLD: 'SOLD',
  CarResponseStatusEnum.REJECTED: 'REJECTED',
  CarResponseStatusEnum.ARCHIVED: 'ARCHIVED',
  CarResponseStatusEnum.EXPIRED: 'EXPIRED',
};

const _$CarResponseTransmissionEnumEnumMap = {
  CarResponseTransmissionEnum.MANUAL: 'MANUAL',
  CarResponseTransmissionEnum.AUTOMATIC: 'AUTOMATIC',
  CarResponseTransmissionEnum.SEMI_AUTOMATIC: 'SEMI_AUTOMATIC',
  CarResponseTransmissionEnum.CVT: 'CVT',
};
