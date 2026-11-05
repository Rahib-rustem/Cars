// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'market_price.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MarketPriceCWProxy {
  MarketPrice available(bool? available);

  MarketPrice comparableCount(int? comparableCount);

  MarketPrice currency(MarketPriceCurrencyEnum? currency);

  MarketPrice median(num? median);

  MarketPrice position(MarketPricePositionEnum? position);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MarketPrice(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MarketPrice(...).copyWith(id: 12, name: "My name")
  /// ````
  MarketPrice call({
    bool? available,
    int? comparableCount,
    MarketPriceCurrencyEnum? currency,
    num? median,
    MarketPricePositionEnum? position,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMarketPrice.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMarketPrice.copyWith.fieldName(...)`
class _$MarketPriceCWProxyImpl implements _$MarketPriceCWProxy {
  const _$MarketPriceCWProxyImpl(this._value);

  final MarketPrice _value;

  @override
  MarketPrice available(bool? available) => this(available: available);

  @override
  MarketPrice comparableCount(int? comparableCount) =>
      this(comparableCount: comparableCount);

  @override
  MarketPrice currency(MarketPriceCurrencyEnum? currency) =>
      this(currency: currency);

  @override
  MarketPrice median(num? median) => this(median: median);

  @override
  MarketPrice position(MarketPricePositionEnum? position) =>
      this(position: position);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MarketPrice(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MarketPrice(...).copyWith(id: 12, name: "My name")
  /// ````
  MarketPrice call({
    Object? available = const $CopyWithPlaceholder(),
    Object? comparableCount = const $CopyWithPlaceholder(),
    Object? currency = const $CopyWithPlaceholder(),
    Object? median = const $CopyWithPlaceholder(),
    Object? position = const $CopyWithPlaceholder(),
  }) {
    return MarketPrice(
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
          : currency as MarketPriceCurrencyEnum?,
      median: median == const $CopyWithPlaceholder()
          ? _value.median
          // ignore: cast_nullable_to_non_nullable
          : median as num?,
      position: position == const $CopyWithPlaceholder()
          ? _value.position
          // ignore: cast_nullable_to_non_nullable
          : position as MarketPricePositionEnum?,
    );
  }
}

extension $MarketPriceCopyWith on MarketPrice {
  /// Returns a callable class that can be used as follows: `instanceOfMarketPrice.copyWith(...)` or like so:`instanceOfMarketPrice.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MarketPriceCWProxy get copyWith => _$MarketPriceCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MarketPrice _$MarketPriceFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MarketPrice', json, ($checkedConvert) {
      final val = MarketPrice(
        available: $checkedConvert('available', (v) => v as bool?),
        comparableCount: $checkedConvert(
          'comparableCount',
          (v) => (v as num?)?.toInt(),
        ),
        currency: $checkedConvert(
          'currency',
          (v) => $enumDecodeNullable(_$MarketPriceCurrencyEnumEnumMap, v),
        ),
        median: $checkedConvert('median', (v) => v as num?),
        position: $checkedConvert(
          'position',
          (v) => $enumDecodeNullable(_$MarketPricePositionEnumEnumMap, v),
        ),
      );
      return val;
    });

Map<String, dynamic> _$MarketPriceToJson(MarketPrice instance) =>
    <String, dynamic>{
      'available': ?instance.available,
      'comparableCount': ?instance.comparableCount,
      'currency': ?_$MarketPriceCurrencyEnumEnumMap[instance.currency],
      'median': ?instance.median,
      'position': ?_$MarketPricePositionEnumEnumMap[instance.position],
    };

const _$MarketPriceCurrencyEnumEnumMap = {
  MarketPriceCurrencyEnum.AZN: 'AZN',
  MarketPriceCurrencyEnum.USD: 'USD',
  MarketPriceCurrencyEnum.EUR: 'EUR',
};

const _$MarketPricePositionEnumEnumMap = {
  MarketPricePositionEnum.BELOW: 'BELOW',
  MarketPricePositionEnum.MARKET: 'MARKET',
  MarketPricePositionEnum.ABOVE: 'ABOVE',
};
