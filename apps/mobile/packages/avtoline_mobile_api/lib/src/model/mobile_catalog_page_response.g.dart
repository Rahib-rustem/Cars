// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_catalog_page_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileCatalogPageResponseCWProxy {
  MobileCatalogPageResponse hasNextPage(bool? hasNextPage);

  MobileCatalogPageResponse items(List<MobileCatalogListingResponse>? items);

  MobileCatalogPageResponse page(int? page);

  MobileCatalogPageResponse size(int? size);

  MobileCatalogPageResponse totalItems(int? totalItems);

  MobileCatalogPageResponse totalPages(int? totalPages);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileCatalogPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileCatalogPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileCatalogPageResponse call({
    bool? hasNextPage,
    List<MobileCatalogListingResponse>? items,
    int? page,
    int? size,
    int? totalItems,
    int? totalPages,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileCatalogPageResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileCatalogPageResponse.copyWith.fieldName(...)`
class _$MobileCatalogPageResponseCWProxyImpl
    implements _$MobileCatalogPageResponseCWProxy {
  const _$MobileCatalogPageResponseCWProxyImpl(this._value);

  final MobileCatalogPageResponse _value;

  @override
  MobileCatalogPageResponse hasNextPage(bool? hasNextPage) =>
      this(hasNextPage: hasNextPage);

  @override
  MobileCatalogPageResponse items(List<MobileCatalogListingResponse>? items) =>
      this(items: items);

  @override
  MobileCatalogPageResponse page(int? page) => this(page: page);

  @override
  MobileCatalogPageResponse size(int? size) => this(size: size);

  @override
  MobileCatalogPageResponse totalItems(int? totalItems) =>
      this(totalItems: totalItems);

  @override
  MobileCatalogPageResponse totalPages(int? totalPages) =>
      this(totalPages: totalPages);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileCatalogPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileCatalogPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileCatalogPageResponse call({
    Object? hasNextPage = const $CopyWithPlaceholder(),
    Object? items = const $CopyWithPlaceholder(),
    Object? page = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? totalItems = const $CopyWithPlaceholder(),
    Object? totalPages = const $CopyWithPlaceholder(),
  }) {
    return MobileCatalogPageResponse(
      hasNextPage: hasNextPage == const $CopyWithPlaceholder()
          ? _value.hasNextPage
          // ignore: cast_nullable_to_non_nullable
          : hasNextPage as bool?,
      items: items == const $CopyWithPlaceholder()
          ? _value.items
          // ignore: cast_nullable_to_non_nullable
          : items as List<MobileCatalogListingResponse>?,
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

extension $MobileCatalogPageResponseCopyWith on MobileCatalogPageResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileCatalogPageResponse.copyWith(...)` or like so:`instanceOfMobileCatalogPageResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileCatalogPageResponseCWProxy get copyWith =>
      _$MobileCatalogPageResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileCatalogPageResponse _$MobileCatalogPageResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileCatalogPageResponse', json, ($checkedConvert) {
  final val = MobileCatalogPageResponse(
    hasNextPage: $checkedConvert('hasNextPage', (v) => v as bool?),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) => MobileCatalogListingResponse.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    page: $checkedConvert('page', (v) => (v as num?)?.toInt()),
    size: $checkedConvert('size', (v) => (v as num?)?.toInt()),
    totalItems: $checkedConvert('totalItems', (v) => (v as num?)?.toInt()),
    totalPages: $checkedConvert('totalPages', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$MobileCatalogPageResponseToJson(
  MobileCatalogPageResponse instance,
) => <String, dynamic>{
  'hasNextPage': ?instance.hasNextPage,
  'items': ?instance.items?.map((e) => e.toJson()).toList(),
  'page': ?instance.page,
  'size': ?instance.size,
  'totalItems': ?instance.totalItems,
  'totalPages': ?instance.totalPages,
};
