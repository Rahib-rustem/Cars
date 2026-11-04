//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'customs_duty_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CustomsDutyRequest {
  /// Returns a new [CustomsDutyRequest] instance.
  CustomsDutyRequest({
    this.engineSize,

    required this.fuelType,

    this.origin,

    required this.price,

    this.priceCurrency,

    required this.year,
  });

  // minimum: 0
  // maximum: 10000
  @JsonKey(name: r'engineSize', required: false, includeIfNull: false)
  final int? engineSize;

  @JsonKey(name: r'fuelType', required: true, includeIfNull: false)
  final CustomsDutyRequestFuelTypeEnum fuelType;

  @JsonKey(name: r'origin', required: false, includeIfNull: false)
  final CustomsDutyRequestOriginEnum? origin;

  // minimum: 0
  // maximum: 100000000
  @JsonKey(name: r'price', required: true, includeIfNull: false)
  final num price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final CustomsDutyRequestPriceCurrencyEnum? priceCurrency;

  // minimum: 1950
  // maximum: 2100
  @JsonKey(name: r'year', required: true, includeIfNull: false)
  final int year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CustomsDutyRequest &&
          other.engineSize == engineSize &&
          other.fuelType == fuelType &&
          other.origin == origin &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.year == year;

  @override
  int get hashCode =>
      engineSize.hashCode +
      fuelType.hashCode +
      origin.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      year.hashCode;

  factory CustomsDutyRequest.fromJson(Map<String, dynamic> json) =>
      _$CustomsDutyRequestFromJson(json);

  Map<String, dynamic> toJson() => _$CustomsDutyRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum CustomsDutyRequestFuelTypeEnum {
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

  const CustomsDutyRequestFuelTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CustomsDutyRequestOriginEnum {
  @JsonValue(r'OTHER')
  OTHER(r'OTHER'),
  @JsonValue(r'FREE_TRADE')
  FREE_TRADE(r'FREE_TRADE');

  const CustomsDutyRequestOriginEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum CustomsDutyRequestPriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const CustomsDutyRequestPriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
