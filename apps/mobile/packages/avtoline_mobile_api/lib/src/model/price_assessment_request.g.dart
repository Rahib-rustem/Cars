// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'price_assessment_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PriceAssessmentRequestCWProxy {
  PriceAssessmentRequest condition(
    PriceAssessmentRequestConditionEnum condition,
  );

  PriceAssessmentRequest forParts(bool? forParts);

  PriceAssessmentRequest hasHit(bool? hasHit);

  PriceAssessmentRequest location(String? location);

  PriceAssessmentRequest make(String make);

  PriceAssessmentRequest model(String model);

  PriceAssessmentRequest painted(bool? painted);

  PriceAssessmentRequest price(num price);

  PriceAssessmentRequest priceCurrency(
    PriceAssessmentRequestPriceCurrencyEnum? priceCurrency,
  );

  PriceAssessmentRequest year(int year);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PriceAssessmentRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PriceAssessmentRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  PriceAssessmentRequest call({
    PriceAssessmentRequestConditionEnum condition,
    bool? forParts,
    bool? hasHit,
    String? location,
    String make,
    String model,
    bool? painted,
    num price,
    PriceAssessmentRequestPriceCurrencyEnum? priceCurrency,
    int year,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPriceAssessmentRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPriceAssessmentRequest.copyWith.fieldName(...)`
class _$PriceAssessmentRequestCWProxyImpl
    implements _$PriceAssessmentRequestCWProxy {
  const _$PriceAssessmentRequestCWProxyImpl(this._value);

  final PriceAssessmentRequest _value;

  @override
  PriceAssessmentRequest condition(
    PriceAssessmentRequestConditionEnum condition,
  ) => this(condition: condition);

  @override
  PriceAssessmentRequest forParts(bool? forParts) => this(forParts: forParts);

  @override
  PriceAssessmentRequest hasHit(bool? hasHit) => this(hasHit: hasHit);

  @override
  PriceAssessmentRequest location(String? location) => this(location: location);

  @override
  PriceAssessmentRequest make(String make) => this(make: make);

  @override
  PriceAssessmentRequest model(String model) => this(model: model);

  @override
  PriceAssessmentRequest painted(bool? painted) => this(painted: painted);

  @override
  PriceAssessmentRequest price(num price) => this(price: price);

  @override
  PriceAssessmentRequest priceCurrency(
    PriceAssessmentRequestPriceCurrencyEnum? priceCurrency,
  ) => this(priceCurrency: priceCurrency);

  @override
  PriceAssessmentRequest year(int year) => this(year: year);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PriceAssessmentRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PriceAssessmentRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  PriceAssessmentRequest call({
    Object? condition = const $CopyWithPlaceholder(),
    Object? forParts = const $CopyWithPlaceholder(),
    Object? hasHit = const $CopyWithPlaceholder(),
    Object? location = const $CopyWithPlaceholder(),
    Object? make = const $CopyWithPlaceholder(),
    Object? model = const $CopyWithPlaceholder(),
    Object? painted = const $CopyWithPlaceholder(),
    Object? price = const $CopyWithPlaceholder(),
    Object? priceCurrency = const $CopyWithPlaceholder(),
    Object? year = const $CopyWithPlaceholder(),
  }) {
    return PriceAssessmentRequest(
      condition: condition == const $CopyWithPlaceholder()
          ? _value.condition
          // ignore: cast_nullable_to_non_nullable
          : condition as PriceAssessmentRequestConditionEnum,
      forParts: forParts == const $CopyWithPlaceholder()
          ? _value.forParts
          // ignore: cast_nullable_to_non_nullable
          : forParts as bool?,
      hasHit: hasHit == const $CopyWithPlaceholder()
          ? _value.hasHit
          // ignore: cast_nullable_to_non_nullable
          : hasHit as bool?,
      location: location == const $CopyWithPlaceholder()
          ? _value.location
          // ignore: cast_nullable_to_non_nullable
          : location as String?,
      make: make == const $CopyWithPlaceholder()
          ? _value.make
          // ignore: cast_nullable_to_non_nullable
          : make as String,
      model: model == const $CopyWithPlaceholder()
          ? _value.model
          // ignore: cast_nullable_to_non_nullable
          : model as String,
      painted: painted == const $CopyWithPlaceholder()
          ? _value.painted
          // ignore: cast_nullable_to_non_nullable
          : painted as bool?,
      price: price == const $CopyWithPlaceholder()
          ? _value.price
          // ignore: cast_nullable_to_non_nullable
          : price as num,
      priceCurrency: priceCurrency == const $CopyWithPlaceholder()
          ? _value.priceCurrency
          // ignore: cast_nullable_to_non_nullable
          : priceCurrency as PriceAssessmentRequestPriceCurrencyEnum?,
      year: year == const $CopyWithPlaceholder()
          ? _value.year
          // ignore: cast_nullable_to_non_nullable
          : year as int,
    );
  }
}

extension $PriceAssessmentRequestCopyWith on PriceAssessmentRequest {
  /// Returns a callable class that can be used as follows: `instanceOfPriceAssessmentRequest.copyWith(...)` or like so:`instanceOfPriceAssessmentRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PriceAssessmentRequestCWProxy get copyWith =>
      _$PriceAssessmentRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PriceAssessmentRequest _$PriceAssessmentRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PriceAssessmentRequest', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['condition', 'make', 'model', 'price', 'year'],
  );
  final val = PriceAssessmentRequest(
    condition: $checkedConvert(
      'condition',
      (v) => $enumDecode(_$PriceAssessmentRequestConditionEnumEnumMap, v),
    ),
    forParts: $checkedConvert('forParts', (v) => v as bool?),
    hasHit: $checkedConvert('hasHit', (v) => v as bool?),
    location: $checkedConvert('location', (v) => v as String?),
    make: $checkedConvert('make', (v) => v as String),
    model: $checkedConvert('model', (v) => v as String),
    painted: $checkedConvert('painted', (v) => v as bool?),
    price: $checkedConvert('price', (v) => v as num),
    priceCurrency: $checkedConvert(
      'priceCurrency',
      (v) => $enumDecodeNullable(
        _$PriceAssessmentRequestPriceCurrencyEnumEnumMap,
        v,
      ),
    ),
    year: $checkedConvert('year', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$PriceAssessmentRequestToJson(
  PriceAssessmentRequest instance,
) => <String, dynamic>{
  'condition':
      _$PriceAssessmentRequestConditionEnumEnumMap[instance.condition]!,
  'forParts': ?instance.forParts,
  'hasHit': ?instance.hasHit,
  'location': ?instance.location,
  'make': instance.make,
  'model': instance.model,
  'painted': ?instance.painted,
  'price': instance.price,
  'priceCurrency':
      ?_$PriceAssessmentRequestPriceCurrencyEnumEnumMap[instance.priceCurrency],
  'year': instance.year,
};

const _$PriceAssessmentRequestConditionEnumEnumMap = {
  PriceAssessmentRequestConditionEnum.NEW: 'NEW',
  PriceAssessmentRequestConditionEnum.USED: 'USED',
  PriceAssessmentRequestConditionEnum.CERTIFIED_PRE_OWNED:
      'CERTIFIED_PRE_OWNED',
};

const _$PriceAssessmentRequestPriceCurrencyEnumEnumMap = {
  PriceAssessmentRequestPriceCurrencyEnum.AZN: 'AZN',
  PriceAssessmentRequestPriceCurrencyEnum.USD: 'USD',
  PriceAssessmentRequestPriceCurrencyEnum.EUR: 'EUR',
};
