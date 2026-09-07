// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_listing_page_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileListingPageResponseCWProxy {
  MobileListingPageResponse hasNextPage(bool? hasNextPage);

  MobileListingPageResponse items(List<CarResponse>? items);

  MobileListingPageResponse page(int? page);

  MobileListingPageResponse size(int? size);

  MobileListingPageResponse totalItems(int? totalItems);

  MobileListingPageResponse totalPages(int? totalPages);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileListingPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileListingPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileListingPageResponse call({
    bool? hasNextPage,
    List<CarResponse>? items,
    int? page,
    int? size,
    int? totalItems,
    int? totalPages,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileListingPageResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileListingPageResponse.copyWith.fieldName(...)`
class _$MobileListingPageResponseCWProxyImpl
    implements _$MobileListingPageResponseCWProxy {
  const _$MobileListingPageResponseCWProxyImpl(this._value);

  final MobileListingPageResponse _value;

  @override
  MobileListingPageResponse hasNextPage(bool? hasNextPage) =>
      this(hasNextPage: hasNextPage);

  @override
  MobileListingPageResponse items(List<CarResponse>? items) =>
      this(items: items);

  @override
  MobileListingPageResponse page(int? page) => this(page: page);

  @override
  MobileListingPageResponse size(int? size) => this(size: size);

  @override
  MobileListingPageResponse totalItems(int? totalItems) =>
      this(totalItems: totalItems);

  @override
  MobileListingPageResponse totalPages(int? totalPages) =>
      this(totalPages: totalPages);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileListingPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileListingPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileListingPageResponse call({
    Object? hasNextPage = const $CopyWithPlaceholder(),
    Object? items = const $CopyWithPlaceholder(),
    Object? page = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? totalItems = const $CopyWithPlaceholder(),
    Object? totalPages = const $CopyWithPlaceholder(),
  }) {
    return MobileListingPageResponse(
      hasNextPage: hasNextPage == const $CopyWithPlaceholder()
          ? _value.hasNextPage
          // ignore: cast_nullable_to_non_nullable
          : hasNextPage as bool?,
      items: items == const $CopyWithPlaceholder()
          ? _value.items
          // ignore: cast_nullable_to_non_nullable
          : items as List<CarResponse>?,
      page: page == const $CopyWithPlaceholder()
          ? _value.page
          // ignore: cast_nullable_to_non_nullable
          : page as int?,
      size: size == const $CopyWithPlaceholder()
          ? _value.size
          // ignore: cast_nullable_to_non_nullable
          : size as int?,
      totalItems: totalItems == const $CopyWithPlaceholder()
          ? _value.totalItems
          // ignore: cast_nullable_to_non_nullable
          : totalItems as int?,
      totalPages: totalPages == const $CopyWithPlaceholder()
          ? _value.totalPages
          // ignore: cast_nullable_to_non_nullable
          : totalPages as int?,
    );
  }
}

extension $MobileListingPageResponseCopyWith on MobileListingPageResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileListingPageResponse.copyWith(...)` or like so:`instanceOfMobileListingPageResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileListingPageResponseCWProxy get copyWith =>
      _$MobileListingPageResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileListingPageResponse _$MobileListingPageResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileListingPageResponse', json, ($checkedConvert) {
  final val = MobileListingPageResponse(
    hasNextPage: $checkedConvert('hasNextPage', (v) => v as bool?),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>?)
          ?.map((e) => CarResponse.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    page: $checkedConvert('page', (v) => (v as num?)?.toInt()),
    size: $checkedConvert('size', (v) => (v as num?)?.toInt()),
    totalItems: $checkedConvert('totalItems', (v) => (v as num?)?.toInt()),
    totalPages: $checkedConvert('totalPages', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$MobileListingPageResponseToJson(
  MobileListingPageResponse instance,
) => <String, dynamic>{
  'hasNextPage': ?instance.hasNextPage,
  'items': ?instance.items?.map((e) => e.toJson()).toList(),
  'page': ?instance.page,
  'size': ?instance.size,
  'totalItems': ?instance.totalItems,
  'totalPages': ?instance.totalPages,
};
