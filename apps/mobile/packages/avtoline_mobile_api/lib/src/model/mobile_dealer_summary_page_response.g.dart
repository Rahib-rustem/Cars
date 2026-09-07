// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_dealer_summary_page_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileDealerSummaryPageResponseCWProxy {
  MobileDealerSummaryPageResponse hasNextPage(bool? hasNextPage);

  MobileDealerSummaryPageResponse items(
    List<MobileDealerSummaryResponse>? items,
  );

  MobileDealerSummaryPageResponse page(int? page);

  MobileDealerSummaryPageResponse size(int? size);

  MobileDealerSummaryPageResponse totalItems(int? totalItems);

  MobileDealerSummaryPageResponse totalPages(int? totalPages);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileDealerSummaryPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileDealerSummaryPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileDealerSummaryPageResponse call({
    bool? hasNextPage,
    List<MobileDealerSummaryResponse>? items,
    int? page,
    int? size,
    int? totalItems,
    int? totalPages,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileDealerSummaryPageResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileDealerSummaryPageResponse.copyWith.fieldName(...)`
class _$MobileDealerSummaryPageResponseCWProxyImpl
    implements _$MobileDealerSummaryPageResponseCWProxy {
  const _$MobileDealerSummaryPageResponseCWProxyImpl(this._value);

  final MobileDealerSummaryPageResponse _value;

  @override
  MobileDealerSummaryPageResponse hasNextPage(bool? hasNextPage) =>
      this(hasNextPage: hasNextPage);

  @override
  MobileDealerSummaryPageResponse items(
    List<MobileDealerSummaryResponse>? items,
  ) => this(items: items);

  @override
  MobileDealerSummaryPageResponse page(int? page) => this(page: page);

  @override
  MobileDealerSummaryPageResponse size(int? size) => this(size: size);

  @override
  MobileDealerSummaryPageResponse totalItems(int? totalItems) =>
      this(totalItems: totalItems);

  @override
  MobileDealerSummaryPageResponse totalPages(int? totalPages) =>
      this(totalPages: totalPages);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileDealerSummaryPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileDealerSummaryPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileDealerSummaryPageResponse call({
    Object? hasNextPage = const $CopyWithPlaceholder(),
    Object? items = const $CopyWithPlaceholder(),
    Object? page = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? totalItems = const $CopyWithPlaceholder(),
    Object? totalPages = const $CopyWithPlaceholder(),
  }) {
    return MobileDealerSummaryPageResponse(
      hasNextPage: hasNextPage == const $CopyWithPlaceholder()
          ? _value.hasNextPage
          // ignore: cast_nullable_to_non_nullable
          : hasNextPage as bool?,
      items: items == const $CopyWithPlaceholder()
          ? _value.items
          // ignore: cast_nullable_to_non_nullable
          : items as List<MobileDealerSummaryResponse>?,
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

extension $MobileDealerSummaryPageResponseCopyWith
    on MobileDealerSummaryPageResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileDealerSummaryPageResponse.copyWith(...)` or like so:`instanceOfMobileDealerSummaryPageResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileDealerSummaryPageResponseCWProxy get copyWith =>
      _$MobileDealerSummaryPageResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileDealerSummaryPageResponse _$MobileDealerSummaryPageResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileDealerSummaryPageResponse', json, ($checkedConvert) {
  final val = MobileDealerSummaryPageResponse(
    hasNextPage: $checkedConvert('hasNextPage', (v) => v as bool?),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) =>
                MobileDealerSummaryResponse.fromJson(e as Map<String, dynamic>),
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

Map<String, dynamic> _$MobileDealerSummaryPageResponseToJson(
  MobileDealerSummaryPageResponse instance,
) => <String, dynamic>{
  'hasNextPage': ?instance.hasNextPage,
  'items': ?instance.items?.map((e) => e.toJson()).toList(),
  'page': ?instance.page,
  'size': ?instance.size,
  'totalItems': ?instance.totalItems,
  'totalPages': ?instance.totalPages,
};
