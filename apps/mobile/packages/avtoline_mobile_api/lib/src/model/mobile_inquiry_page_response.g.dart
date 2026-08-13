// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_inquiry_page_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileInquiryPageResponseCWProxy {
  MobileInquiryPageResponse items(List<InquiryResponse>? items);

  MobileInquiryPageResponse page(int? page);

  MobileInquiryPageResponse size(int? size);

  MobileInquiryPageResponse totalItems(int? totalItems);

  MobileInquiryPageResponse totalPages(int? totalPages);

  MobileInquiryPageResponse hasNextPage(bool? hasNextPage);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileInquiryPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileInquiryPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileInquiryPageResponse call({
    List<InquiryResponse>? items,
    int? page,
    int? size,
    int? totalItems,
    int? totalPages,
    bool? hasNextPage,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileInquiryPageResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileInquiryPageResponse.copyWith.fieldName(...)`
class _$MobileInquiryPageResponseCWProxyImpl
    implements _$MobileInquiryPageResponseCWProxy {
  const _$MobileInquiryPageResponseCWProxyImpl(this._value);

  final MobileInquiryPageResponse _value;

  @override
  MobileInquiryPageResponse items(List<InquiryResponse>? items) =>
      this(items: items);

  @override
  MobileInquiryPageResponse page(int? page) => this(page: page);

  @override
  MobileInquiryPageResponse size(int? size) => this(size: size);

  @override
  MobileInquiryPageResponse totalItems(int? totalItems) =>
      this(totalItems: totalItems);

  @override
  MobileInquiryPageResponse totalPages(int? totalPages) =>
      this(totalPages: totalPages);

  @override
  MobileInquiryPageResponse hasNextPage(bool? hasNextPage) =>
      this(hasNextPage: hasNextPage);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileInquiryPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileInquiryPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileInquiryPageResponse call({
    Object? items = const $CopyWithPlaceholder(),
    Object? page = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? totalItems = const $CopyWithPlaceholder(),
    Object? totalPages = const $CopyWithPlaceholder(),
    Object? hasNextPage = const $CopyWithPlaceholder(),
  }) {
    return MobileInquiryPageResponse(
      items: items == const $CopyWithPlaceholder()
          ? _value.items
          // ignore: cast_nullable_to_non_nullable
          : items as List<InquiryResponse>?,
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
      hasNextPage: hasNextPage == const $CopyWithPlaceholder()
          ? _value.hasNextPage
          // ignore: cast_nullable_to_non_nullable
          : hasNextPage as bool?,
    );
  }
}

extension $MobileInquiryPageResponseCopyWith on MobileInquiryPageResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileInquiryPageResponse.copyWith(...)` or like so:`instanceOfMobileInquiryPageResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileInquiryPageResponseCWProxy get copyWith =>
      _$MobileInquiryPageResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileInquiryPageResponse _$MobileInquiryPageResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileInquiryPageResponse', json, ($checkedConvert) {
  final val = MobileInquiryPageResponse(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>?)
          ?.map((e) => InquiryResponse.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    page: $checkedConvert('page', (v) => (v as num?)?.toInt()),
    size: $checkedConvert('size', (v) => (v as num?)?.toInt()),
    totalItems: $checkedConvert('totalItems', (v) => (v as num?)?.toInt()),
    totalPages: $checkedConvert('totalPages', (v) => (v as num?)?.toInt()),
    hasNextPage: $checkedConvert('hasNextPage', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$MobileInquiryPageResponseToJson(
  MobileInquiryPageResponse instance,
) => <String, dynamic>{
  'items': ?instance.items?.map((e) => e.toJson()).toList(),
  'page': ?instance.page,
  'size': ?instance.size,
  'totalItems': ?instance.totalItems,
  'totalPages': ?instance.totalPages,
  'hasNextPage': ?instance.hasNextPage,
};
