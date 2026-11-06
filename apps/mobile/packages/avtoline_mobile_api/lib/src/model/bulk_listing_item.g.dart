// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bulk_listing_item.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$BulkListingItemCWProxy {
  BulkListingItem errorCode(String? errorCode);

  BulkListingItem id(int? id);

  BulkListingItem newPrice(num? newPrice);

  BulkListingItem ok(bool? ok);

  BulkListingItem params(Map<String, Object>? params);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkListingItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkListingItem(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkListingItem call({
    String? errorCode,
    int? id,
    num? newPrice,
    bool? ok,
    Map<String, Object>? params,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfBulkListingItem.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfBulkListingItem.copyWith.fieldName(...)`
class _$BulkListingItemCWProxyImpl implements _$BulkListingItemCWProxy {
  const _$BulkListingItemCWProxyImpl(this._value);

  final BulkListingItem _value;

  @override
  BulkListingItem errorCode(String? errorCode) => this(errorCode: errorCode);

  @override
  BulkListingItem id(int? id) => this(id: id);

  @override
  BulkListingItem newPrice(num? newPrice) => this(newPrice: newPrice);

  @override
  BulkListingItem ok(bool? ok) => this(ok: ok);

  @override
  BulkListingItem params(Map<String, Object>? params) => this(params: params);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkListingItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkListingItem(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkListingItem call({
    Object? errorCode = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? newPrice = const $CopyWithPlaceholder(),
    Object? ok = const $CopyWithPlaceholder(),
    Object? params = const $CopyWithPlaceholder(),
  }) {
    return BulkListingItem(
      errorCode: errorCode == const $CopyWithPlaceholder()
          ? _value.errorCode
          // ignore: cast_nullable_to_non_nullable
          : errorCode as String?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      newPrice: newPrice == const $CopyWithPlaceholder()
          ? _value.newPrice
          // ignore: cast_nullable_to_non_nullable
          : newPrice as num?,
      ok: ok == const $CopyWithPlaceholder()
          ? _value.ok
          // ignore: cast_nullable_to_non_nullable
          : ok as bool?,
      params: params == const $CopyWithPlaceholder()
          ? _value.params
          // ignore: cast_nullable_to_non_nullable
          : params as Map<String, Object>?,
    );
  }
}

extension $BulkListingItemCopyWith on BulkListingItem {
  /// Returns a callable class that can be used as follows: `instanceOfBulkListingItem.copyWith(...)` or like so:`instanceOfBulkListingItem.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$BulkListingItemCWProxy get copyWith => _$BulkListingItemCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BulkListingItem _$BulkListingItemFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BulkListingItem', json, ($checkedConvert) {
      final val = BulkListingItem(
        errorCode: $checkedConvert('errorCode', (v) => v as String?),
        id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
        newPrice: $checkedConvert('newPrice', (v) => v as num?),
        ok: $checkedConvert('ok', (v) => v as bool?),
        params: $checkedConvert(
          'params',
          (v) => (v as Map<String, dynamic>?)?.map(
            (k, e) => MapEntry(k, e as Object),
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$BulkListingItemToJson(BulkListingItem instance) =>
    <String, dynamic>{
      'errorCode': ?instance.errorCode,
      'id': ?instance.id,
      'newPrice': ?instance.newPrice,
      'ok': ?instance.ok,
      'params': ?instance.params,
    };
