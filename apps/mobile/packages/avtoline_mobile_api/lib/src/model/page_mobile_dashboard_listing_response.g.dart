// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'page_mobile_dashboard_listing_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PageMobileDashboardListingResponseCWProxy {
  PageMobileDashboardListingResponse totalElements(int? totalElements);

  PageMobileDashboardListingResponse totalPages(int? totalPages);

  PageMobileDashboardListingResponse pageable(PageableObject? pageable);

  PageMobileDashboardListingResponse numberOfElements(int? numberOfElements);

  PageMobileDashboardListingResponse first(bool? first);

  PageMobileDashboardListingResponse last(bool? last);

  PageMobileDashboardListingResponse size(int? size);

  PageMobileDashboardListingResponse content(
    List<MobileDashboardListingResponse>? content,
  );

  PageMobileDashboardListingResponse number(int? number);

  PageMobileDashboardListingResponse sort(SortObject? sort);

  PageMobileDashboardListingResponse empty(bool? empty);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PageMobileDashboardListingResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PageMobileDashboardListingResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  PageMobileDashboardListingResponse call({
    int? totalElements,
    int? totalPages,
    PageableObject? pageable,
    int? numberOfElements,
    bool? first,
    bool? last,
    int? size,
    List<MobileDashboardListingResponse>? content,
    int? number,
    SortObject? sort,
    bool? empty,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPageMobileDashboardListingResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPageMobileDashboardListingResponse.copyWith.fieldName(...)`
class _$PageMobileDashboardListingResponseCWProxyImpl
    implements _$PageMobileDashboardListingResponseCWProxy {
  const _$PageMobileDashboardListingResponseCWProxyImpl(this._value);

  final PageMobileDashboardListingResponse _value;

  @override
  PageMobileDashboardListingResponse totalElements(int? totalElements) =>
      this(totalElements: totalElements);

  @override
  PageMobileDashboardListingResponse totalPages(int? totalPages) =>
      this(totalPages: totalPages);

  @override
  PageMobileDashboardListingResponse pageable(PageableObject? pageable) =>
      this(pageable: pageable);

  @override
  PageMobileDashboardListingResponse numberOfElements(int? numberOfElements) =>
      this(numberOfElements: numberOfElements);

  @override
  PageMobileDashboardListingResponse first(bool? first) => this(first: first);

  @override
  PageMobileDashboardListingResponse last(bool? last) => this(last: last);

  @override
  PageMobileDashboardListingResponse size(int? size) => this(size: size);

  @override
  PageMobileDashboardListingResponse content(
    List<MobileDashboardListingResponse>? content,
  ) => this(content: content);

  @override
  PageMobileDashboardListingResponse number(int? number) =>
      this(number: number);

  @override
  PageMobileDashboardListingResponse sort(SortObject? sort) => this(sort: sort);

  @override
  PageMobileDashboardListingResponse empty(bool? empty) => this(empty: empty);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PageMobileDashboardListingResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PageMobileDashboardListingResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  PageMobileDashboardListingResponse call({
    Object? totalElements = const $CopyWithPlaceholder(),
    Object? totalPages = const $CopyWithPlaceholder(),
    Object? pageable = const $CopyWithPlaceholder(),
    Object? numberOfElements = const $CopyWithPlaceholder(),
    Object? first = const $CopyWithPlaceholder(),
    Object? last = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? content = const $CopyWithPlaceholder(),
    Object? number = const $CopyWithPlaceholder(),
    Object? sort = const $CopyWithPlaceholder(),
    Object? empty = const $CopyWithPlaceholder(),
  }) {
    return PageMobileDashboardListingResponse(
      totalElements: totalElements == const $CopyWithPlaceholder()
          ? _value.totalElements
          // ignore: cast_nullable_to_non_nullable
          : totalElements as int?,
      totalPages: totalPages == const $CopyWithPlaceholder()
          ? _value.totalPages
          // ignore: cast_nullable_to_non_nullable
          : totalPages as int?,
      pageable: pageable == const $CopyWithPlaceholder()
          ? _value.pageable
          // ignore: cast_nullable_to_non_nullable
          : pageable as PageableObject?,
      numberOfElements: numberOfElements == const $CopyWithPlaceholder()
          ? _value.numberOfElements
          // ignore: cast_nullable_to_non_nullable
          : numberOfElements as int?,
      first: first == const $CopyWithPlaceholder()
          ? _value.first
          // ignore: cast_nullable_to_non_nullable
          : first as bool?,
      last: last == const $CopyWithPlaceholder()
          ? _value.last
          // ignore: cast_nullable_to_non_nullable
          : last as bool?,
      size: size == const $CopyWithPlaceholder()
          ? _value.size
          // ignore: cast_nullable_to_non_nullable
          : size as int?,
      content: content == const $CopyWithPlaceholder()
          ? _value.content
          // ignore: cast_nullable_to_non_nullable
          : content as List<MobileDashboardListingResponse>?,
      number: number == const $CopyWithPlaceholder()
          ? _value.number
          // ignore: cast_nullable_to_non_nullable
          : number as int?,
      sort: sort == const $CopyWithPlaceholder()
          ? _value.sort
          // ignore: cast_nullable_to_non_nullable
          : sort as SortObject?,
      empty: empty == const $CopyWithPlaceholder()
          ? _value.empty
          // ignore: cast_nullable_to_non_nullable
          : empty as bool?,
    );
  }
}

extension $PageMobileDashboardListingResponseCopyWith
    on PageMobileDashboardListingResponse {
  /// Returns a callable class that can be used as follows: `instanceOfPageMobileDashboardListingResponse.copyWith(...)` or like so:`instanceOfPageMobileDashboardListingResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PageMobileDashboardListingResponseCWProxy get copyWith =>
      _$PageMobileDashboardListingResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PageMobileDashboardListingResponse _$PageMobileDashboardListingResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PageMobileDashboardListingResponse', json, (
  $checkedConvert,
) {
  final val = PageMobileDashboardListingResponse(
    totalElements: $checkedConvert(
      'totalElements',
      (v) => (v as num?)?.toInt(),
    ),
    totalPages: $checkedConvert('totalPages', (v) => (v as num?)?.toInt()),
    pageable: $checkedConvert(
      'pageable',
      (v) =>
          v == null ? null : PageableObject.fromJson(v as Map<String, dynamic>),
    ),
    numberOfElements: $checkedConvert(
      'numberOfElements',
      (v) => (v as num?)?.toInt(),
    ),
    first: $checkedConvert('first', (v) => v as bool?),
    last: $checkedConvert('last', (v) => v as bool?),
    size: $checkedConvert('size', (v) => (v as num?)?.toInt()),
    content: $checkedConvert(
      'content',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) => MobileDashboardListingResponse.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    number: $checkedConvert('number', (v) => (v as num?)?.toInt()),
    sort: $checkedConvert(
      'sort',
      (v) => v == null ? null : SortObject.fromJson(v as Map<String, dynamic>),
    ),
    empty: $checkedConvert('empty', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$PageMobileDashboardListingResponseToJson(
  PageMobileDashboardListingResponse instance,
) => <String, dynamic>{
  'totalElements': ?instance.totalElements,
  'totalPages': ?instance.totalPages,
  'pageable': ?instance.pageable?.toJson(),
  'numberOfElements': ?instance.numberOfElements,
  'first': ?instance.first,
  'last': ?instance.last,
  'size': ?instance.size,
  'content': ?instance.content?.map((e) => e.toJson()).toList(),
  'number': ?instance.number,
  'sort': ?instance.sort?.toJson(),
  'empty': ?instance.empty,
};
