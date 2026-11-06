// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bulk_listing_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$BulkListingRequestCWProxy {
  BulkListingRequest action(BulkListingRequestActionEnum action);

  BulkListingRequest ids(List<int> ids);

  BulkListingRequest price(BulkPriceChange? price);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkListingRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkListingRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkListingRequest call({
    BulkListingRequestActionEnum action,
    List<int> ids,
    BulkPriceChange? price,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfBulkListingRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfBulkListingRequest.copyWith.fieldName(...)`
class _$BulkListingRequestCWProxyImpl implements _$BulkListingRequestCWProxy {
  const _$BulkListingRequestCWProxyImpl(this._value);

  final BulkListingRequest _value;

  @override
  BulkListingRequest action(BulkListingRequestActionEnum action) =>
      this(action: action);

  @override
  BulkListingRequest ids(List<int> ids) => this(ids: ids);

  @override
  BulkListingRequest price(BulkPriceChange? price) => this(price: price);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkListingRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkListingRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkListingRequest call({
    Object? action = const $CopyWithPlaceholder(),
    Object? ids = const $CopyWithPlaceholder(),
    Object? price = const $CopyWithPlaceholder(),
  }) {
    return BulkListingRequest(
      action: action == const $CopyWithPlaceholder()
          ? _value.action
          // ignore: cast_nullable_to_non_nullable
          : action as BulkListingRequestActionEnum,
      ids: ids == const $CopyWithPlaceholder()
          ? _value.ids
          // ignore: cast_nullable_to_non_nullable
          : ids as List<int>,
      price: price == const $CopyWithPlaceholder()
          ? _value.price
          // ignore: cast_nullable_to_non_nullable
          : price as BulkPriceChange?,
    );
  }
}

extension $BulkListingRequestCopyWith on BulkListingRequest {
  /// Returns a callable class that can be used as follows: `instanceOfBulkListingRequest.copyWith(...)` or like so:`instanceOfBulkListingRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$BulkListingRequestCWProxy get copyWith =>
      _$BulkListingRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BulkListingRequest _$BulkListingRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BulkListingRequest', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['action', 'ids']);
      final val = BulkListingRequest(
        action: $checkedConvert(
          'action',
          (v) => $enumDecode(_$BulkListingRequestActionEnumEnumMap, v),
        ),
        ids: $checkedConvert(
          'ids',
          (v) => (v as List<dynamic>).map((e) => (e as num).toInt()).toList(),
        ),
        price: $checkedConvert(
          'price',
          (v) => v == null
              ? null
              : BulkPriceChange.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$BulkListingRequestToJson(BulkListingRequest instance) =>
    <String, dynamic>{
      'action': _$BulkListingRequestActionEnumEnumMap[instance.action]!,
      'ids': instance.ids,
      'price': ?instance.price?.toJson(),
    };

const _$BulkListingRequestActionEnumEnumMap = {
  BulkListingRequestActionEnum.MARK_SOLD: 'MARK_SOLD',
  BulkListingRequestActionEnum.BUMP: 'BUMP',
  BulkListingRequestActionEnum.CHANGE_PRICE: 'CHANGE_PRICE',
  BulkListingRequestActionEnum.DELETE: 'DELETE',
};
