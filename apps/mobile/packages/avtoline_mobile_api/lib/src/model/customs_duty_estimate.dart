//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/duty_line_item.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'customs_duty_estimate.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CustomsDutyEstimate {
  /// Returns a new [CustomsDutyEstimate] instance.
  CustomsDutyEstimate({
    this.approximateYear,

    this.calculatedAt,

    this.customsValueAzn,

    this.lineItems,

    this.totalAzn,

    this.usdCourse,
  });

  @JsonKey(name: r'approximateYear', required: false, includeIfNull: false)
  final bool? approximateYear;

  @JsonKey(name: r'calculatedAt', required: false, includeIfNull: false)
  final DateTime? calculatedAt;

  @JsonKey(name: r'customsValueAzn', required: false, includeIfNull: false)
  final num? customsValueAzn;

  @JsonKey(name: r'lineItems', required: false, includeIfNull: false)
  final List<DutyLineItem>? lineItems;

  @JsonKey(name: r'totalAzn', required: false, includeIfNull: false)
  final num? totalAzn;

  @JsonKey(name: r'usdCourse', required: false, includeIfNull: false)
  final num? usdCourse;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CustomsDutyEstimate &&
          other.approximateYear == approximateYear &&
          other.calculatedAt == calculatedAt &&
          other.customsValueAzn == customsValueAzn &&
          other.lineItems == lineItems &&
          other.totalAzn == totalAzn &&
          other.usdCourse == usdCourse;

  @override
  int get hashCode =>
      approximateYear.hashCode +
      calculatedAt.hashCode +
      customsValueAzn.hashCode +
      lineItems.hashCode +
      totalAzn.hashCode +
      usdCourse.hashCode;

  factory CustomsDutyEstimate.fromJson(Map<String, dynamic> json) =>
      _$CustomsDutyEstimateFromJson(json);

  Map<String, dynamic> toJson() => _$CustomsDutyEstimateToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
