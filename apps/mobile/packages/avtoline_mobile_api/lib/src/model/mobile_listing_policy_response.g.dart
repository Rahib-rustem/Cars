// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_listing_policy_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileListingPolicyResponseCWProxy {
  MobileListingPolicyResponse sellerType(
    MobileListingPolicyResponseSellerTypeEnum? sellerType,
  );

  MobileListingPolicyResponse listingCreationAllowed(
    bool? listingCreationAllowed,
  );

  MobileListingPolicyResponse orderListingsEnabled(bool? orderListingsEnabled);

  MobileListingPolicyResponse orderListingRequired(bool? orderListingRequired);

  MobileListingPolicyResponse regularMinimumImages(int? regularMinimumImages);

  MobileListingPolicyResponse orderMinimumImages(int? orderMinimumImages);

  MobileListingPolicyResponse eligibleOrderMakes(
    List<String>? eligibleOrderMakes,
  );

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileListingPolicyResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileListingPolicyResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileListingPolicyResponse call({
    MobileListingPolicyResponseSellerTypeEnum? sellerType,
    bool? listingCreationAllowed,
    bool? orderListingsEnabled,
    bool? orderListingRequired,
    int? regularMinimumImages,
    int? orderMinimumImages,
    List<String>? eligibleOrderMakes,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileListingPolicyResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileListingPolicyResponse.copyWith.fieldName(...)`
class _$MobileListingPolicyResponseCWProxyImpl
    implements _$MobileListingPolicyResponseCWProxy {
  const _$MobileListingPolicyResponseCWProxyImpl(this._value);

  final MobileListingPolicyResponse _value;

  @override
  MobileListingPolicyResponse sellerType(
    MobileListingPolicyResponseSellerTypeEnum? sellerType,
  ) => this(sellerType: sellerType);

  @override
  MobileListingPolicyResponse listingCreationAllowed(
    bool? listingCreationAllowed,
  ) => this(listingCreationAllowed: listingCreationAllowed);

  @override
  MobileListingPolicyResponse orderListingsEnabled(
    bool? orderListingsEnabled,
  ) => this(orderListingsEnabled: orderListingsEnabled);

  @override
  MobileListingPolicyResponse orderListingRequired(
    bool? orderListingRequired,
  ) => this(orderListingRequired: orderListingRequired);

  @override
  MobileListingPolicyResponse regularMinimumImages(int? regularMinimumImages) =>
      this(regularMinimumImages: regularMinimumImages);

  @override
  MobileListingPolicyResponse orderMinimumImages(int? orderMinimumImages) =>
      this(orderMinimumImages: orderMinimumImages);

  @override
  MobileListingPolicyResponse eligibleOrderMakes(
    List<String>? eligibleOrderMakes,
  ) => this(eligibleOrderMakes: eligibleOrderMakes);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileListingPolicyResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileListingPolicyResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileListingPolicyResponse call({
    Object? sellerType = const $CopyWithPlaceholder(),
    Object? listingCreationAllowed = const $CopyWithPlaceholder(),
    Object? orderListingsEnabled = const $CopyWithPlaceholder(),
    Object? orderListingRequired = const $CopyWithPlaceholder(),
    Object? regularMinimumImages = const $CopyWithPlaceholder(),
    Object? orderMinimumImages = const $CopyWithPlaceholder(),
    Object? eligibleOrderMakes = const $CopyWithPlaceholder(),
  }) {
    return MobileListingPolicyResponse(
      sellerType: sellerType == const $CopyWithPlaceholder()
          ? _value.sellerType
          // ignore: cast_nullable_to_non_nullable
          : sellerType as MobileListingPolicyResponseSellerTypeEnum?,
      listingCreationAllowed:
          listingCreationAllowed == const $CopyWithPlaceholder()
          ? _value.listingCreationAllowed
          // ignore: cast_nullable_to_non_nullable
          : listingCreationAllowed as bool?,
      orderListingsEnabled: orderListingsEnabled == const $CopyWithPlaceholder()
          ? _value.orderListingsEnabled
          // ignore: cast_nullable_to_non_nullable
          : orderListingsEnabled as bool?,
      orderListingRequired: orderListingRequired == const $CopyWithPlaceholder()
          ? _value.orderListingRequired
          // ignore: cast_nullable_to_non_nullable
          : orderListingRequired as bool?,
      regularMinimumImages: regularMinimumImages == const $CopyWithPlaceholder()
          ? _value.regularMinimumImages
          // ignore: cast_nullable_to_non_nullable
          : regularMinimumImages as int?,
      orderMinimumImages: orderMinimumImages == const $CopyWithPlaceholder()
          ? _value.orderMinimumImages
          // ignore: cast_nullable_to_non_nullable
          : orderMinimumImages as int?,
      eligibleOrderMakes: eligibleOrderMakes == const $CopyWithPlaceholder()
          ? _value.eligibleOrderMakes
          // ignore: cast_nullable_to_non_nullable
          : eligibleOrderMakes as List<String>?,
    );
  }
}

extension $MobileListingPolicyResponseCopyWith on MobileListingPolicyResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileListingPolicyResponse.copyWith(...)` or like so:`instanceOfMobileListingPolicyResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileListingPolicyResponseCWProxy get copyWith =>
      _$MobileListingPolicyResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileListingPolicyResponse _$MobileListingPolicyResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileListingPolicyResponse', json, ($checkedConvert) {
  final val = MobileListingPolicyResponse(
    sellerType: $checkedConvert(
      'sellerType',
      (v) => $enumDecodeNullable(
        _$MobileListingPolicyResponseSellerTypeEnumEnumMap,
        v,
      ),
    ),
    listingCreationAllowed: $checkedConvert(
      'listingCreationAllowed',
      (v) => v as bool?,
    ),
    orderListingsEnabled: $checkedConvert(
      'orderListingsEnabled',
      (v) => v as bool?,
    ),
    orderListingRequired: $checkedConvert(
      'orderListingRequired',
      (v) => v as bool?,
    ),
    regularMinimumImages: $checkedConvert(
      'regularMinimumImages',
      (v) => (v as num?)?.toInt(),
    ),
    orderMinimumImages: $checkedConvert(
      'orderMinimumImages',
      (v) => (v as num?)?.toInt(),
    ),
    eligibleOrderMakes: $checkedConvert(
      'eligibleOrderMakes',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$MobileListingPolicyResponseToJson(
  MobileListingPolicyResponse instance,
) => <String, dynamic>{
  'sellerType':
      ?_$MobileListingPolicyResponseSellerTypeEnumEnumMap[instance.sellerType],
  'listingCreationAllowed': ?instance.listingCreationAllowed,
  'orderListingsEnabled': ?instance.orderListingsEnabled,
  'orderListingRequired': ?instance.orderListingRequired,
  'regularMinimumImages': ?instance.regularMinimumImages,
  'orderMinimumImages': ?instance.orderMinimumImages,
  'eligibleOrderMakes': ?instance.eligibleOrderMakes,
};

const _$MobileListingPolicyResponseSellerTypeEnumEnumMap = {
  MobileListingPolicyResponseSellerTypeEnum.PERSONAL: 'PERSONAL',
  MobileListingPolicyResponseSellerTypeEnum.SHOWROOM: 'SHOWROOM',
  MobileListingPolicyResponseSellerTypeEnum.IMPORTER: 'IMPORTER',
};
