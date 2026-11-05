//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'price_assessment_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PriceAssessmentRequest {
  /// Returns a new [PriceAssessmentRequest] instance.
  PriceAssessmentRequest({
    required this.condition,

    this.forParts,

    this.hasHit,

    this.location,

    required this.make,

    required this.model,

    this.painted,

    required this.price,

    this.priceCurrency,

    required this.year,
  });

  @JsonKey(name: r'condition', required: true, includeIfNull: false)
  final PriceAssessmentRequestConditionEnum condition;

  @JsonKey(name: r'forParts', required: false, includeIfNull: false)
  final bool? forParts;

  @JsonKey(name: r'hasHit', required: false, includeIfNull: false)
  final bool? hasHit;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'make', required: true, includeIfNull: false)
  final String make;

  @JsonKey(name: r'model', required: true, includeIfNull: false)
  final String model;

  @JsonKey(name: r'painted', required: false, includeIfNull: false)
  final bool? painted;

  // minimum: 0.01
  @JsonKey(name: r'price', required: true, includeIfNull: false)
  final num price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final PriceAssessmentRequestPriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'year', required: true, includeIfNull: false)
  final int year;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PriceAssessmentRequest &&
          other.condition == condition &&
          other.forParts == forParts &&
          other.hasHit == hasHit &&
          other.location == location &&
          other.make == make &&
          other.model == model &&
          other.painted == painted &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.year == year;

  @override
  int get hashCode =>
      condition.hashCode +
      forParts.hashCode +
      hasHit.hashCode +
      location.hashCode +
      make.hashCode +
      model.hashCode +
      painted.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      year.hashCode;

  factory PriceAssessmentRequest.fromJson(Map<String, dynamic> json) =>
      _$PriceAssessmentRequestFromJson(json);

  Map<String, dynamic> toJson() => _$PriceAssessmentRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum PriceAssessmentRequestConditionEnum {
  @JsonValue(r'NEW')
  NEW(r'NEW'),
  @JsonValue(r'USED')
  USED(r'USED'),
  @JsonValue(r'CERTIFIED_PRE_OWNED')
  CERTIFIED_PRE_OWNED(r'CERTIFIED_PRE_OWNED');

  const PriceAssessmentRequestConditionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum PriceAssessmentRequestPriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const PriceAssessmentRequestPriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
