// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'stats_totals.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$StatsTotalsCWProxy {
  StatsTotals favorites(int? favorites);

  StatsTotals inquiries(int? inquiries);

  StatsTotals phoneReveals(int? phoneReveals);

  StatsTotals views(int? views);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `StatsTotals(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// StatsTotals(...).copyWith(id: 12, name: "My name")
  /// ````
  StatsTotals call({
    int? favorites,
    int? inquiries,
    int? phoneReveals,
    int? views,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfStatsTotals.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfStatsTotals.copyWith.fieldName(...)`
class _$StatsTotalsCWProxyImpl implements _$StatsTotalsCWProxy {
  const _$StatsTotalsCWProxyImpl(this._value);

  final StatsTotals _value;

  @override
  StatsTotals favorites(int? favorites) => this(favorites: favorites);

  @override
  StatsTotals inquiries(int? inquiries) => this(inquiries: inquiries);

  @override
  StatsTotals phoneReveals(int? phoneReveals) =>
      this(phoneReveals: phoneReveals);

  @override
  StatsTotals views(int? views) => this(views: views);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `StatsTotals(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// StatsTotals(...).copyWith(id: 12, name: "My name")
  /// ````
  StatsTotals call({
    Object? favorites = const $CopyWithPlaceholder(),
    Object? inquiries = const $CopyWithPlaceholder(),
    Object? phoneReveals = const $CopyWithPlaceholder(),
    Object? views = const $CopyWithPlaceholder(),
  }) {
    return StatsTotals(
      favorites: favorites == const $CopyWithPlaceholder()
          ? _value.favorites
          // ignore: cast_nullable_to_non_nullable
          : favorites as int?,
      inquiries: inquiries == const $CopyWithPlaceholder()
          ? _value.inquiries
          // ignore: cast_nullable_to_non_nullable
          : inquiries as int?,
      phoneReveals: phoneReveals == const $CopyWithPlaceholder()
          ? _value.phoneReveals
          // ignore: cast_nullable_to_non_nullable
          : phoneReveals as int?,
      views: views == const $CopyWithPlaceholder()
          ? _value.views
          // ignore: cast_nullable_to_non_nullable
          : views as int?,
    );
  }
}

extension $StatsTotalsCopyWith on StatsTotals {
  /// Returns a callable class that can be used as follows: `instanceOfStatsTotals.copyWith(...)` or like so:`instanceOfStatsTotals.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$StatsTotalsCWProxy get copyWith => _$StatsTotalsCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StatsTotals _$StatsTotalsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('StatsTotals', json, ($checkedConvert) {
      final val = StatsTotals(
        favorites: $checkedConvert('favorites', (v) => (v as num?)?.toInt()),
        inquiries: $checkedConvert('inquiries', (v) => (v as num?)?.toInt()),
        phoneReveals: $checkedConvert(
          'phoneReveals',
          (v) => (v as num?)?.toInt(),
        ),
        views: $checkedConvert('views', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$StatsTotalsToJson(StatsTotals instance) =>
    <String, dynamic>{
      'favorites': ?instance.favorites,
      'inquiries': ?instance.inquiries,
      'phoneReveals': ?instance.phoneReveals,
      'views': ?instance.views,
    };
