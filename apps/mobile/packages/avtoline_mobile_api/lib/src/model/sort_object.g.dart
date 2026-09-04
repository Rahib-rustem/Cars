// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sort_object.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$SortObjectCWProxy {
  SortObject unsorted(bool? unsorted);

  SortObject sorted(bool? sorted);

  SortObject empty(bool? empty);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `SortObject(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// SortObject(...).copyWith(id: 12, name: "My name")
  /// ````
  SortObject call({bool? unsorted, bool? sorted, bool? empty});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfSortObject.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfSortObject.copyWith.fieldName(...)`
class _$SortObjectCWProxyImpl implements _$SortObjectCWProxy {
  const _$SortObjectCWProxyImpl(this._value);

  final SortObject _value;

  @override
  SortObject unsorted(bool? unsorted) => this(unsorted: unsorted);

  @override
  SortObject sorted(bool? sorted) => this(sorted: sorted);

  @override
  SortObject empty(bool? empty) => this(empty: empty);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `SortObject(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// SortObject(...).copyWith(id: 12, name: "My name")
  /// ````
  SortObject call({
    Object? unsorted = const $CopyWithPlaceholder(),
    Object? sorted = const $CopyWithPlaceholder(),
    Object? empty = const $CopyWithPlaceholder(),
  }) {
    return SortObject(
      unsorted: unsorted == const $CopyWithPlaceholder()
          ? _value.unsorted
          // ignore: cast_nullable_to_non_nullable
          : unsorted as bool?,
      sorted: sorted == const $CopyWithPlaceholder()
          ? _value.sorted
          // ignore: cast_nullable_to_non_nullable
          : sorted as bool?,
      empty: empty == const $CopyWithPlaceholder()
          ? _value.empty
          // ignore: cast_nullable_to_non_nullable
          : empty as bool?,
    );
  }
}

extension $SortObjectCopyWith on SortObject {
  /// Returns a callable class that can be used as follows: `instanceOfSortObject.copyWith(...)` or like so:`instanceOfSortObject.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$SortObjectCWProxy get copyWith => _$SortObjectCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SortObject _$SortObjectFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SortObject', json, ($checkedConvert) {
      final val = SortObject(
        unsorted: $checkedConvert('unsorted', (v) => v as bool?),
        sorted: $checkedConvert('sorted', (v) => v as bool?),
        empty: $checkedConvert('empty', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$SortObjectToJson(SortObject instance) =>
    <String, dynamic>{
      'unsorted': ?instance.unsorted,
      'sorted': ?instance.sorted,
      'empty': ?instance.empty,
    };
