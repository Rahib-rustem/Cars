// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_notification_page_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileNotificationPageResponseCWProxy {
  MobileNotificationPageResponse items(List<MobileNotificationResponse>? items);

  MobileNotificationPageResponse page(int? page);

  MobileNotificationPageResponse size(int? size);

  MobileNotificationPageResponse totalItems(int? totalItems);

  MobileNotificationPageResponse totalPages(int? totalPages);

  MobileNotificationPageResponse hasNextPage(bool? hasNextPage);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileNotificationPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileNotificationPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileNotificationPageResponse call({
    List<MobileNotificationResponse>? items,
    int? page,
    int? size,
    int? totalItems,
    int? totalPages,
    bool? hasNextPage,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileNotificationPageResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileNotificationPageResponse.copyWith.fieldName(...)`
class _$MobileNotificationPageResponseCWProxyImpl
    implements _$MobileNotificationPageResponseCWProxy {
  const _$MobileNotificationPageResponseCWProxyImpl(this._value);

  final MobileNotificationPageResponse _value;

  @override
  MobileNotificationPageResponse items(
    List<MobileNotificationResponse>? items,
  ) => this(items: items);

  @override
  MobileNotificationPageResponse page(int? page) => this(page: page);

  @override
  MobileNotificationPageResponse size(int? size) => this(size: size);

  @override
  MobileNotificationPageResponse totalItems(int? totalItems) =>
      this(totalItems: totalItems);

  @override
  MobileNotificationPageResponse totalPages(int? totalPages) =>
      this(totalPages: totalPages);

  @override
  MobileNotificationPageResponse hasNextPage(bool? hasNextPage) =>
      this(hasNextPage: hasNextPage);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileNotificationPageResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileNotificationPageResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileNotificationPageResponse call({
    Object? items = const $CopyWithPlaceholder(),
    Object? page = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? totalItems = const $CopyWithPlaceholder(),
    Object? totalPages = const $CopyWithPlaceholder(),
    Object? hasNextPage = const $CopyWithPlaceholder(),
  }) {
    return MobileNotificationPageResponse(
      items: items == const $CopyWithPlaceholder()
          ? _value.items
          // ignore: cast_nullable_to_non_nullable
          : items as List<MobileNotificationResponse>?,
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

extension $MobileNotificationPageResponseCopyWith
    on MobileNotificationPageResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileNotificationPageResponse.copyWith(...)` or like so:`instanceOfMobileNotificationPageResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileNotificationPageResponseCWProxy get copyWith =>
      _$MobileNotificationPageResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileNotificationPageResponse _$MobileNotificationPageResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileNotificationPageResponse', json, ($checkedConvert) {
  final val = MobileNotificationPageResponse(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) =>
                MobileNotificationResponse.fromJson(e as Map<String, dynamic>),
          )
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

Map<String, dynamic> _$MobileNotificationPageResponseToJson(
  MobileNotificationPageResponse instance,
) => <String, dynamic>{
  'items': ?instance.items?.map((e) => e.toJson()).toList(),
  'page': ?instance.page,
  'size': ?instance.size,
  'totalItems': ?instance.totalItems,
  'totalPages': ?instance.totalPages,
  'hasNextPage': ?instance.hasNextPage,
};
