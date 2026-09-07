// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dealer_stats_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DealerStatsResponseCWProxy {
  DealerStatsResponse activeListings(int? activeListings);

  DealerStatsResponse inquiriesThisMonth(int? inquiriesThisMonth);

  DealerStatsResponse pendingListings(int? pendingListings);

  DealerStatsResponse totalViews(int? totalViews);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DealerStatsResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DealerStatsResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  DealerStatsResponse call({
    int? activeListings,
    int? inquiriesThisMonth,
    int? pendingListings,
    int? totalViews,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDealerStatsResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDealerStatsResponse.copyWith.fieldName(...)`
class _$DealerStatsResponseCWProxyImpl implements _$DealerStatsResponseCWProxy {
  const _$DealerStatsResponseCWProxyImpl(this._value);

  final DealerStatsResponse _value;

  @override
  DealerStatsResponse activeListings(int? activeListings) =>
      this(activeListings: activeListings);

  @override
  DealerStatsResponse inquiriesThisMonth(int? inquiriesThisMonth) =>
      this(inquiriesThisMonth: inquiriesThisMonth);

  @override
  DealerStatsResponse pendingListings(int? pendingListings) =>
      this(pendingListings: pendingListings);

  @override
  DealerStatsResponse totalViews(int? totalViews) =>
      this(totalViews: totalViews);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DealerStatsResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DealerStatsResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  DealerStatsResponse call({
    Object? activeListings = const $CopyWithPlaceholder(),
    Object? inquiriesThisMonth = const $CopyWithPlaceholder(),
    Object? pendingListings = const $CopyWithPlaceholder(),
    Object? totalViews = const $CopyWithPlaceholder(),
  }) {
    return DealerStatsResponse(
      activeListings: activeListings == const $CopyWithPlaceholder()
          ? _value.activeListings
          // ignore: cast_nullable_to_non_nullable
          : activeListings as int?,
      inquiriesThisMonth: inquiriesThisMonth == const $CopyWithPlaceholder()
          ? _value.inquiriesThisMonth
          // ignore: cast_nullable_to_non_nullable
          : inquiriesThisMonth as int?,
      pendingListings: pendingListings == const $CopyWithPlaceholder()
          ? _value.pendingListings
          // ignore: cast_nullable_to_non_nullable
          : pendingListings as int?,
      totalViews: totalViews == const $CopyWithPlaceholder()
          ? _value.totalViews
          // ignore: cast_nullable_to_non_nullable
          : totalViews as int?,
    );
  }
}

extension $DealerStatsResponseCopyWith on DealerStatsResponse {
  /// Returns a callable class that can be used as follows: `instanceOfDealerStatsResponse.copyWith(...)` or like so:`instanceOfDealerStatsResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DealerStatsResponseCWProxy get copyWith =>
      _$DealerStatsResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DealerStatsResponse _$DealerStatsResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DealerStatsResponse', json, ($checkedConvert) {
      final val = DealerStatsResponse(
        activeListings: $checkedConvert(
          'activeListings',
          (v) => (v as num?)?.toInt(),
        ),
        inquiriesThisMonth: $checkedConvert(
          'inquiriesThisMonth',
          (v) => (v as num?)?.toInt(),
        ),
        pendingListings: $checkedConvert(
          'pendingListings',
          (v) => (v as num?)?.toInt(),
        ),
        totalViews: $checkedConvert('totalViews', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$DealerStatsResponseToJson(
  DealerStatsResponse instance,
) => <String, dynamic>{
  'activeListings': ?instance.activeListings,
  'inquiriesThisMonth': ?instance.inquiriesThisMonth,
  'pendingListings': ?instance.pendingListings,
  'totalViews': ?instance.totalViews,
};
