// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customs_duty_estimate.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$CustomsDutyEstimateCWProxy {
  CustomsDutyEstimate approximateYear(bool? approximateYear);

  CustomsDutyEstimate calculatedAt(DateTime? calculatedAt);

  CustomsDutyEstimate customsValueAzn(num? customsValueAzn);

  CustomsDutyEstimate lineItems(List<DutyLineItem>? lineItems);

  CustomsDutyEstimate totalAzn(num? totalAzn);

  CustomsDutyEstimate usdCourse(num? usdCourse);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CustomsDutyEstimate(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CustomsDutyEstimate(...).copyWith(id: 12, name: "My name")
  /// ````
  CustomsDutyEstimate call({
    bool? approximateYear,
    DateTime? calculatedAt,
    num? customsValueAzn,
    List<DutyLineItem>? lineItems,
    num? totalAzn,
    num? usdCourse,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfCustomsDutyEstimate.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfCustomsDutyEstimate.copyWith.fieldName(...)`
class _$CustomsDutyEstimateCWProxyImpl implements _$CustomsDutyEstimateCWProxy {
  const _$CustomsDutyEstimateCWProxyImpl(this._value);

  final CustomsDutyEstimate _value;

  @override
  CustomsDutyEstimate approximateYear(bool? approximateYear) =>
      this(approximateYear: approximateYear);

  @override
  CustomsDutyEstimate calculatedAt(DateTime? calculatedAt) =>
      this(calculatedAt: calculatedAt);

  @override
  CustomsDutyEstimate customsValueAzn(num? customsValueAzn) =>
      this(customsValueAzn: customsValueAzn);

  @override
  CustomsDutyEstimate lineItems(List<DutyLineItem>? lineItems) =>
      this(lineItems: lineItems);

  @override
  CustomsDutyEstimate totalAzn(num? totalAzn) => this(totalAzn: totalAzn);

  @override
  CustomsDutyEstimate usdCourse(num? usdCourse) => this(usdCourse: usdCourse);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CustomsDutyEstimate(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CustomsDutyEstimate(...).copyWith(id: 12, name: "My name")
  /// ````
  CustomsDutyEstimate call({
    Object? approximateYear = const $CopyWithPlaceholder(),
    Object? calculatedAt = const $CopyWithPlaceholder(),
    Object? customsValueAzn = const $CopyWithPlaceholder(),
    Object? lineItems = const $CopyWithPlaceholder(),
    Object? totalAzn = const $CopyWithPlaceholder(),
    Object? usdCourse = const $CopyWithPlaceholder(),
  }) {
    return CustomsDutyEstimate(
      approximateYear: approximateYear == const $CopyWithPlaceholder()
          ? _value.approximateYear
          // ignore: cast_nullable_to_non_nullable
          : approximateYear as bool?,
      calculatedAt: calculatedAt == const $CopyWithPlaceholder()
          ? _value.calculatedAt
          // ignore: cast_nullable_to_non_nullable
          : calculatedAt as DateTime?,
      customsValueAzn: customsValueAzn == const $CopyWithPlaceholder()
          ? _value.customsValueAzn
          // ignore: cast_nullable_to_non_nullable
          : customsValueAzn as num?,
      lineItems: lineItems == const $CopyWithPlaceholder()
          ? _value.lineItems
          // ignore: cast_nullable_to_non_nullable
          : lineItems as List<DutyLineItem>?,
      totalAzn: totalAzn == const $CopyWithPlaceholder()
          ? _value.totalAzn
          // ignore: cast_nullable_to_non_nullable
          : totalAzn as num?,
      usdCourse: usdCourse == const $CopyWithPlaceholder()
          ? _value.usdCourse
          // ignore: cast_nullable_to_non_nullable
          : usdCourse as num?,
    );
  }
}

extension $CustomsDutyEstimateCopyWith on CustomsDutyEstimate {
  /// Returns a callable class that can be used as follows: `instanceOfCustomsDutyEstimate.copyWith(...)` or like so:`instanceOfCustomsDutyEstimate.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$CustomsDutyEstimateCWProxy get copyWith =>
      _$CustomsDutyEstimateCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CustomsDutyEstimate _$CustomsDutyEstimateFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CustomsDutyEstimate', json, ($checkedConvert) {
      final val = CustomsDutyEstimate(
        approximateYear: $checkedConvert('approximateYear', (v) => v as bool?),
        calculatedAt: $checkedConvert(
          'calculatedAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        customsValueAzn: $checkedConvert('customsValueAzn', (v) => v as num?),
        lineItems: $checkedConvert(
          'lineItems',
          (v) => (v as List<dynamic>?)
              ?.map((e) => DutyLineItem.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        totalAzn: $checkedConvert('totalAzn', (v) => v as num?),
        usdCourse: $checkedConvert('usdCourse', (v) => v as num?),
      );
      return val;
    });

Map<String, dynamic> _$CustomsDutyEstimateToJson(
  CustomsDutyEstimate instance,
) => <String, dynamic>{
  'approximateYear': ?instance.approximateYear,
  'calculatedAt': ?instance.calculatedAt?.toIso8601String(),
  'customsValueAzn': ?instance.customsValueAzn,
  'lineItems': ?instance.lineItems?.map((e) => e.toJson()).toList(),
  'totalAzn': ?instance.totalAzn,
  'usdCourse': ?instance.usdCourse,
};
