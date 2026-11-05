// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'listing_daily_stats_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ListingDailyStatsResponseCWProxy {
  ListingDailyStatsResponse carId(int? carId);

  ListingDailyStatsResponse carTitle(String? carTitle);

  ListingDailyStatsResponse days(List<DayStats>? days);

  ListingDailyStatsResponse from(DateTime? from);

  ListingDailyStatsResponse to(DateTime? to);

  ListingDailyStatsResponse totals(StatsTotals? totals);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ListingDailyStatsResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ListingDailyStatsResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  ListingDailyStatsResponse call({
    int? carId,
    String? carTitle,
    List<DayStats>? days,
    DateTime? from,
    DateTime? to,
    StatsTotals? totals,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfListingDailyStatsResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfListingDailyStatsResponse.copyWith.fieldName(...)`
class _$ListingDailyStatsResponseCWProxyImpl
    implements _$ListingDailyStatsResponseCWProxy {
  const _$ListingDailyStatsResponseCWProxyImpl(this._value);

  final ListingDailyStatsResponse _value;

  @override
  ListingDailyStatsResponse carId(int? carId) => this(carId: carId);

  @override
  ListingDailyStatsResponse carTitle(String? carTitle) =>
      this(carTitle: carTitle);

  @override
  ListingDailyStatsResponse days(List<DayStats>? days) => this(days: days);

  @override
  ListingDailyStatsResponse from(DateTime? from) => this(from: from);

  @override
  ListingDailyStatsResponse to(DateTime? to) => this(to: to);

  @override
  ListingDailyStatsResponse totals(StatsTotals? totals) => this(totals: totals);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ListingDailyStatsResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ListingDailyStatsResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  ListingDailyStatsResponse call({
    Object? carId = const $CopyWithPlaceholder(),
    Object? carTitle = const $CopyWithPlaceholder(),
    Object? days = const $CopyWithPlaceholder(),
    Object? from = const $CopyWithPlaceholder(),
    Object? to = const $CopyWithPlaceholder(),
    Object? totals = const $CopyWithPlaceholder(),
  }) {
    return ListingDailyStatsResponse(
      carId: carId == const $CopyWithPlaceholder()
          ? _value.carId
          // ignore: cast_nullable_to_non_nullable
          : carId as int?,
      carTitle: carTitle == const $CopyWithPlaceholder()
          ? _value.carTitle
          // ignore: cast_nullable_to_non_nullable
          : carTitle as String?,
      days: days == const $CopyWithPlaceholder()
          ? _value.days
          // ignore: cast_nullable_to_non_nullable
          : days as List<DayStats>?,
      from: from == const $CopyWithPlaceholder()
          ? _value.from
          // ignore: cast_nullable_to_non_nullable
          : from as DateTime?,
      to: to == const $CopyWithPlaceholder()
          ? _value.to
          // ignore: cast_nullable_to_non_nullable
          : to as DateTime?,
      totals: totals == const $CopyWithPlaceholder()
          ? _value.totals
          // ignore: cast_nullable_to_non_nullable
          : totals as StatsTotals?,
    );
  }
}

extension $ListingDailyStatsResponseCopyWith on ListingDailyStatsResponse {
  /// Returns a callable class that can be used as follows: `instanceOfListingDailyStatsResponse.copyWith(...)` or like so:`instanceOfListingDailyStatsResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ListingDailyStatsResponseCWProxy get copyWith =>
      _$ListingDailyStatsResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ListingDailyStatsResponse _$ListingDailyStatsResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ListingDailyStatsResponse', json, ($checkedConvert) {
  final val = ListingDailyStatsResponse(
    carId: $checkedConvert('carId', (v) => (v as num?)?.toInt()),
    carTitle: $checkedConvert('carTitle', (v) => v as String?),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>?)
          ?.map((e) => DayStats.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    from: $checkedConvert(
      'from',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    to: $checkedConvert(
      'to',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    totals: $checkedConvert(
      'totals',
      (v) => v == null ? null : StatsTotals.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ListingDailyStatsResponseToJson(
  ListingDailyStatsResponse instance,
) => <String, dynamic>{
  'carId': ?instance.carId,
  'carTitle': ?instance.carTitle,
  'days': ?instance.days?.map((e) => e.toJson()).toList(),
  'from': ?instance.from?.toIso8601String(),
  'to': ?instance.to?.toIso8601String(),
  'totals': ?instance.totals?.toJson(),
};
