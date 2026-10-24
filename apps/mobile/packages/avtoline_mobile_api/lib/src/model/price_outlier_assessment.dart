//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'price_outlier_assessment.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PriceOutlierAssessment {
  /// Returns a new [PriceOutlierAssessment] instance.
  PriceOutlierAssessment({
    this.available,

    this.comparableCount,

    this.currency,

    this.lowerBound,

    this.median,

    this.outlier,

    this.relaxedForCondition,

    this.upperBound,
  });

  @JsonKey(name: r'available', required: false, includeIfNull: false)
  final bool? available;

  @JsonKey(name: r'comparableCount', required: false, includeIfNull: false)
  final int? comparableCount;

  @JsonKey(name: r'currency', required: false, includeIfNull: false)
  final PriceOutlierAssessmentCurrencyEnum? currency;

  @JsonKey(name: r'lowerBound', required: false, includeIfNull: false)
  final num? lowerBound;

  @JsonKey(name: r'median', required: false, includeIfNull: false)
  final num? median;

  @JsonKey(name: r'outlier', required: false, includeIfNull: false)
  final bool? outlier;

  @JsonKey(name: r'relaxedForCondition', required: false, includeIfNull: false)
  final bool? relaxedForCondition;

  @JsonKey(name: r'upperBound', required: false, includeIfNull: false)
  final num? upperBound;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PriceOutlierAssessment &&
          other.available == available &&
          other.comparableCount == comparableCount &&
          other.currency == currency &&
          other.lowerBound == lowerBound &&
          other.median == median &&
          other.outlier == outlier &&
          other.relaxedForCondition == relaxedForCondition &&
          other.upperBound == upperBound;

  @override
  int get hashCode =>
      available.hashCode +
      comparableCount.hashCode +
      currency.hashCode +
      lowerBound.hashCode +
      median.hashCode +
      outlier.hashCode +
      relaxedForCondition.hashCode +
      upperBound.hashCode;

  factory PriceOutlierAssessment.fromJson(Map<String, dynamic> json) =>
      _$PriceOutlierAssessmentFromJson(json);

  Map<String, dynamic> toJson() => _$PriceOutlierAssessmentToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum PriceOutlierAssessmentCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const PriceOutlierAssessmentCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
