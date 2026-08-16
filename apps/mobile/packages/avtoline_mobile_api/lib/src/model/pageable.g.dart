// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pageable.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PageableCWProxy {
  Pageable page(int? page);

  Pageable size(int? size);

  Pageable sort(List<String>? sort);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `Pageable(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// Pageable(...).copyWith(id: 12, name: "My name")
  /// ````
  Pageable call({int? page, int? size, List<String>? sort});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPageable.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPageable.copyWith.fieldName(...)`
class _$PageableCWProxyImpl implements _$PageableCWProxy {
  const _$PageableCWProxyImpl(this._value);

  final Pageable _value;

  @override
  Pageable page(int? page) => this(page: page);

  @override
  Pageable size(int? size) => this(size: size);

  @override
  Pageable sort(List<String>? sort) => this(sort: sort);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `Pageable(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// Pageable(...).copyWith(id: 12, name: "My name")
  /// ````
  Pageable call({
    Object? page = const $CopyWithPlaceholder(),
    Object? size = const $CopyWithPlaceholder(),
    Object? sort = const $CopyWithPlaceholder(),
  }) {
    return Pageable(
      page: page == const $CopyWithPlaceholder()
          ? _value.page
          // ignore: cast_nullable_to_non_nullable
          : page as int?,
      size: size == const $CopyWithPlaceholder()
          ? _value.size
          // ignore: cast_nullable_to_non_nullable
          : size as int?,
      sort: sort == const $CopyWithPlaceholder()
          ? _value.sort
          // ignore: cast_nullable_to_non_nullable
          : sort as List<String>?,
    );
  }
}

extension $PageableCopyWith on Pageable {
  /// Returns a callable class that can be used as follows: `instanceOfPageable.copyWith(...)` or like so:`instanceOfPageable.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PageableCWProxy get copyWith => _$PageableCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Pageable _$PageableFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Pageable', json, ($checkedConvert) {
      final val = Pageable(
        page: $checkedConvert('page', (v) => (v as num?)?.toInt()),
        size: $checkedConvert('size', (v) => (v as num?)?.toInt()),
        sort: $checkedConvert(
          'sort',
          (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PageableToJson(Pageable instance) => <String, dynamic>{
  'page': ?instance.page,
  'size': ?instance.size,
  'sort': ?instance.sort,
};
