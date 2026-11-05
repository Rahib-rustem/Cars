// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bulk_listing_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$BulkListingResponseCWProxy {
  BulkListingResponse failedCount(int? failedCount);

  BulkListingResponse okCount(int? okCount);

  BulkListingResponse results(List<BulkListingItem>? results);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkListingResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkListingResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkListingResponse call({
    int? failedCount,
    int? okCount,
    List<BulkListingItem>? results,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfBulkListingResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfBulkListingResponse.copyWith.fieldName(...)`
class _$BulkListingResponseCWProxyImpl implements _$BulkListingResponseCWProxy {
  const _$BulkListingResponseCWProxyImpl(this._value);

  final BulkListingResponse _value;

  @override
  BulkListingResponse failedCount(int? failedCount) =>
      this(failedCount: failedCount);

  @override
  BulkListingResponse okCount(int? okCount) => this(okCount: okCount);

  @override
  BulkListingResponse results(List<BulkListingItem>? results) =>
      this(results: results);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkListingResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkListingResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkListingResponse call({
    Object? failedCount = const $CopyWithPlaceholder(),
    Object? okCount = const $CopyWithPlaceholder(),
    Object? results = const $CopyWithPlaceholder(),
  }) {
    return BulkListingResponse(
      failedCount: failedCount == const $CopyWithPlaceholder()
          ? _value.failedCount
          // ignore: cast_nullable_to_non_nullable
          : failedCount as int?,
      okCount: okCount == const $CopyWithPlaceholder()
          ? _value.okCount
          // ignore: cast_nullable_to_non_nullable
          : okCount as int?,
      results: results == const $CopyWithPlaceholder()
          ? _value.results
          // ignore: cast_nullable_to_non_nullable
          : results as List<BulkListingItem>?,
    );
  }
}

extension $BulkListingResponseCopyWith on BulkListingResponse {
  /// Returns a callable class that can be used as follows: `instanceOfBulkListingResponse.copyWith(...)` or like so:`instanceOfBulkListingResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$BulkListingResponseCWProxy get copyWith =>
      _$BulkListingResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BulkListingResponse _$BulkListingResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BulkListingResponse', json, ($checkedConvert) {
      final val = BulkListingResponse(
        failedCount: $checkedConvert(
          'failedCount',
          (v) => (v as num?)?.toInt(),
        ),
        okCount: $checkedConvert('okCount', (v) => (v as num?)?.toInt()),
        results: $checkedConvert(
          'results',
          (v) => (v as List<dynamic>?)
              ?.map((e) => BulkListingItem.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$BulkListingResponseToJson(
  BulkListingResponse instance,
) => <String, dynamic>{
  'failedCount': ?instance.failedCount,
  'okCount': ?instance.okCount,
  'results': ?instance.results?.map((e) => e.toJson()).toList(),
};
