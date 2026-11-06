//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'market_price.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MarketPrice {
  /// Returns a new [MarketPrice] instance.
  MarketPrice({
    this.available,

    this.comparableCount,

    this.currency,

    this.median,

    this.position,
  });

  @JsonKey(name: r'available', required: false, includeIfNull: false)
  final bool? available;

  @JsonKey(name: r'comparableCount', required: false, includeIfNull: false)
  final int? comparableCount;

  @JsonKey(name: r'currency', required: false, includeIfNull: false)
  final MarketPriceCurrencyEnum? currency;

  @JsonKey(name: r'median', required: false, includeIfNull: false)
  final num? median;

  @JsonKey(name: r'position', required: false, includeIfNull: false)
  final MarketPricePositionEnum? position;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MarketPrice &&
          other.available == available &&
          other.comparableCount == comparableCount &&
          other.currency == currency &&
          other.median == median &&
          other.position == position;

  @override
  int get hashCode =>
      available.hashCode +
      comparableCount.hashCode +
      currency.hashCode +
      median.hashCode +
      position.hashCode;

  factory MarketPrice.fromJson(Map<String, dynamic> json) =>
      _$MarketPriceFromJson(json);

  Map<String, dynamic> toJson() => _$MarketPriceToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MarketPriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const MarketPriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum MarketPricePositionEnum {
  @JsonValue(r'BELOW')
  BELOW(r'BELOW'),
  @JsonValue(r'MARKET')
  MARKET(r'MARKET'),
  @JsonValue(r'ABOVE')
  ABOVE(r'ABOVE');

  const MarketPricePositionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
