// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pageable_object.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PageableObjectCWProxy {
  PageableObject unpaged(bool? unpaged);

  PageableObject paged(bool? paged);

  PageableObject pageNumber(int? pageNumber);

  PageableObject pageSize(int? pageSize);

  PageableObject offset(int? offset);

  PageableObject sort(SortObject? sort);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PageableObject(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PageableObject(...).copyWith(id: 12, name: "My name")
  /// ````
  PageableObject call({
    bool? unpaged,
    bool? paged,
    int? pageNumber,
    int? pageSize,
    int? offset,
    SortObject? sort,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPageableObject.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPageableObject.copyWith.fieldName(...)`
class _$PageableObjectCWProxyImpl implements _$PageableObjectCWProxy {
  const _$PageableObjectCWProxyImpl(this._value);

  final PageableObject _value;

  @override
  PageableObject unpaged(bool? unpaged) => this(unpaged: unpaged);

  @override
  PageableObject paged(bool? paged) => this(paged: paged);

  @override
  PageableObject pageNumber(int? pageNumber) => this(pageNumber: pageNumber);

  @override
  PageableObject pageSize(int? pageSize) => this(pageSize: pageSize);

  @override
  PageableObject offset(int? offset) => this(offset: offset);

  @override
  PageableObject sort(SortObject? sort) => this(sort: sort);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `PageableObject(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// PageableObject(...).copyWith(id: 12, name: "My name")
  /// ````
  PageableObject call({
    Object? unpaged = const $CopyWithPlaceholder(),
    Object? paged = const $CopyWithPlaceholder(),
    Object? pageNumber = const $CopyWithPlaceholder(),
    Object? pageSize = const $CopyWithPlaceholder(),
    Object? offset = const $CopyWithPlaceholder(),
    Object? sort = const $CopyWithPlaceholder(),
  }) {
    return PageableObject(
      unpaged: unpaged == const $CopyWithPlaceholder()
          ? _value.unpaged
          // ignore: cast_nullable_to_non_nullable
          : unpaged as bool?,
      paged: paged == const $CopyWithPlaceholder()
          ? _value.paged
          // ignore: cast_nullable_to_non_nullable
          : paged as bool?,
      pageNumber: pageNumber == const $CopyWithPlaceholder()
          ? _value.pageNumber
          // ignore: cast_nullable_to_non_nullable
          : pageNumber as int?,
      pageSize: pageSize == const $CopyWithPlaceholder()
          ? _value.pageSize
          // ignore: cast_nullable_to_non_nullable
          : pageSize as int?,
      offset: offset == const $CopyWithPlaceholder()
          ? _value.offset
          // ignore: cast_nullable_to_non_nullable
          : offset as int?,
      sort: sort == const $CopyWithPlaceholder()
          ? _value.sort
          // ignore: cast_nullable_to_non_nullable
          : sort as SortObject?,
    );
  }
}

extension $PageableObjectCopyWith on PageableObject {
  /// Returns a callable class that can be used as follows: `instanceOfPageableObject.copyWith(...)` or like so:`instanceOfPageableObject.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PageableObjectCWProxy get copyWith => _$PageableObjectCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PageableObject _$PageableObjectFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PageableObject', json, ($checkedConvert) {
      final val = PageableObject(
        unpaged: $checkedConvert('unpaged', (v) => v as bool?),
        paged: $checkedConvert('paged', (v) => v as bool?),
        pageNumber: $checkedConvert('pageNumber', (v) => (v as num?)?.toInt()),
        pageSize: $checkedConvert('pageSize', (v) => (v as num?)?.toInt()),
        offset: $checkedConvert('offset', (v) => (v as num?)?.toInt()),
        sort: $checkedConvert(
          'sort',
          (v) =>
              v == null ? null : SortObject.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PageableObjectToJson(PageableObject instance) =>
    <String, dynamic>{
      'unpaged': ?instance.unpaged,
      'paged': ?instance.paged,
      'pageNumber': ?instance.pageNumber,
      'pageSize': ?instance.pageSize,
      'offset': ?instance.offset,
      'sort': ?instance.sort?.toJson(),
    };
