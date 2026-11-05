// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'price_outlier_assessment.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PriceOutlierAssessmentCWProxy {
  PriceOutlierAssessment available(bool? available);

  PriceOutlierAssessment comparableCount(int? comparableCount);

  PriceOutlierAssessment currency(PriceOutlierAssessmentCurrencyEnum? currency);

  PriceOutlierAssessment lowerBound(num? lowerBound);

  PriceOutlierAssessment median(num? median);

  PriceOutlierAssessment outlier(bool? outlier);

  PriceOutlierAssessment relaxedForCondition(bool? relaxedForCondition);

  PriceOutlierAssessment upperBound(num? upperBound);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PriceOutlierAssessment(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PriceOutlierAssessment(...).copyWith(id: 12, name: "My name")
  /// ````
  PriceOutlierAssessment call({
    bool? available,
    int? comparableCount,
    PriceOutlierAssessmentCurrencyEnum? currency,
    num? lowerBound,
    num? median,
    bool? outlier,
    bool? relaxedForCondition,
    num? upperBound,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPriceOutlierAssessment.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPriceOutlierAssessment.copyWith.fieldName(...)`
class _$PriceOutlierAssessmentCWProxyImpl
    implements _$PriceOutlierAssessmentCWProxy {
  const _$PriceOutlierAssessmentCWProxyImpl(this._value);

  final PriceOutlierAssessment _value;

  @override
  PriceOutlierAssessment available(bool? available) =>
      this(available: available);

  @override
  PriceOutlierAssessment comparableCount(int? comparableCount) =>
      this(comparableCount: comparableCount);

  @override
  PriceOutlierAssessment currency(
    PriceOutlierAssessmentCurrencyEnum? currency,
  ) => this(currency: currency);

  @override
  PriceOutlierAssessment lowerBound(num? lowerBound) =>
      this(lowerBound: lowerBound);

  @override
  PriceOutlierAssessment median(num? median) => this(median: median);

  @override
  PriceOutlierAssessment outlier(bool? outlier) => this(outlier: outlier);

  @override
  PriceOutlierAssessment relaxedForCondition(bool? relaxedForCondition) =>
      this(relaxedForCondition: relaxedForCondition);

  @override
  PriceOutlierAssessment upperBound(num? upperBound) =>
      this(upperBound: upperBound);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PriceOutlierAssessment(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PriceOutlierAssessment(...).copyWith(id: 12, name: "My name")
  /// ````
  PriceOutlierAssessment call({
    Object? available = const $CopyWithPlaceholder(),
    Object? comparableCount = const $CopyWithPlaceholder(),
    Object? currency = const $CopyWithPlaceholder(),
    Object? lowerBound = const $CopyWithPlaceholder(),
    Object? median = const $CopyWithPlaceholder(),
    Object? outlier = const $CopyWithPlaceholder(),
    Object? relaxedForCondition = const $CopyWithPlaceholder(),
    Object? upperBound = const $CopyWithPlaceholder(),
  }) {
    return PriceOutlierAssessment(
      available: available == const $CopyWithPlaceholder()
          ? _value.available
          // ignore: cast_nullable_to_non_nullable
          : available as bool?,
      comparableCount: comparableCount == const $CopyWithPlaceholder()
          ? _value.comparableCount
          // ignore: cast_nullable_to_non_nullable
          : comparableCount as int?,
      currency: currency == const $CopyWithPlaceholder()
          ? _value.currency
          // ignore: cast_nullable_to_non_nullable
          : currency as PriceOutlierAssessmentCurrencyEnum?,
      lowerBound: lowerBound == const $CopyWithPlaceholder()
          ? _value.lowerBound
          // ignore: cast_nullable_to_non_nullable
          : lowerBound as num?,
      median: median == const $CopyWithPlaceholder()
          ? _value.median
          // ignore: cast_nullable_to_non_nullable
          : median as num?,
      outlier: outlier == const $CopyWithPlaceholder()
          ? _value.outlier
          // ignore: cast_nullable_to_non_nullable
          : outlier as bool?,
      relaxedForCondition: relaxedForCondition == const $CopyWithPlaceholder()
          ? _value.relaxedForCondition
          // ignore: cast_nullable_to_non_nullable
          : relaxedForCondition as bool?,
      upperBound: upperBound == const $CopyWithPlaceholder()
          ? _value.upperBound
          // ignore: cast_nullable_to_non_nullable
          : upperBound as num?,
    );
  }
}

extension $PriceOutlierAssessmentCopyWith on PriceOutlierAssessment {
  /// Returns a callable class that can be used as follows: `instanceOfPriceOutlierAssessment.copyWith(...)` or like so:`instanceOfPriceOutlierAssessment.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PriceOutlierAssessmentCWProxy get copyWith =>
      _$PriceOutlierAssessmentCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PriceOutlierAssessment _$PriceOutlierAssessmentFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PriceOutlierAssessment', json, ($checkedConvert) {
  final val = PriceOutlierAssessment(
    available: $checkedConvert('available', (v) => v as bool?),
    comparableCount: $checkedConvert(
      'comparableCount',
      (v) => (v as num?)?.toInt(),
    ),
    currency: $checkedConvert(
      'currency',
      (v) =>
          $enumDecodeNullable(_$PriceOutlierAssessmentCurrencyEnumEnumMap, v),
    ),
    lowerBound: $checkedConvert('lowerBound', (v) => v as num?),
    median: $checkedConvert('median', (v) => v as num?),
    outlier: $checkedConvert('outlier', (v) => v as bool?),
    relaxedForCondition: $checkedConvert(
      'relaxedForCondition',
      (v) => v as bool?,
    ),
    upperBound: $checkedConvert('upperBound', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$PriceOutlierAssessmentToJson(
  PriceOutlierAssessment instance,
) => <String, dynamic>{
  'available': ?instance.available,
  'comparableCount': ?instance.comparableCount,
  'currency': ?_$PriceOutlierAssessmentCurrencyEnumEnumMap[instance.currency],
  'lowerBound': ?instance.lowerBound,
  'median': ?instance.median,
  'outlier': ?instance.outlier,
  'relaxedForCondition': ?instance.relaxedForCondition,
  'upperBound': ?instance.upperBound,
};

const _$PriceOutlierAssessmentCurrencyEnumEnumMap = {
  PriceOutlierAssessmentCurrencyEnum.AZN: 'AZN',
  PriceOutlierAssessmentCurrencyEnum.USD: 'USD',
  PriceOutlierAssessmentCurrencyEnum.EUR: 'EUR',
};
