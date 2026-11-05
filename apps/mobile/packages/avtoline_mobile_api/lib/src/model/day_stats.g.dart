// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'day_stats.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DayStatsCWProxy {
  DayStats day(DateTime? day);

  DayStats favorites(int? favorites);

  DayStats inquiries(int? inquiries);

  DayStats phoneReveals(int? phoneReveals);

  DayStats views(int? views);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DayStats(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DayStats(...).copyWith(id: 12, name: "My name")
  /// ````
  DayStats call({
    DateTime? day,
    int? favorites,
    int? inquiries,
    int? phoneReveals,
    int? views,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDayStats.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDayStats.copyWith.fieldName(...)`
class _$DayStatsCWProxyImpl implements _$DayStatsCWProxy {
  const _$DayStatsCWProxyImpl(this._value);

  final DayStats _value;

  @override
  DayStats day(DateTime? day) => this(day: day);

  @override
  DayStats favorites(int? favorites) => this(favorites: favorites);

  @override
  DayStats inquiries(int? inquiries) => this(inquiries: inquiries);

  @override
  DayStats phoneReveals(int? phoneReveals) => this(phoneReveals: phoneReveals);

  @override
  DayStats views(int? views) => this(views: views);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DayStats(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DayStats(...).copyWith(id: 12, name: "My name")
  /// ````
  DayStats call({
    Object? day = const $CopyWithPlaceholder(),
    Object? favorites = const $CopyWithPlaceholder(),
    Object? inquiries = const $CopyWithPlaceholder(),
    Object? phoneReveals = const $CopyWithPlaceholder(),
    Object? views = const $CopyWithPlaceholder(),
  }) {
    return DayStats(
      day: day == const $CopyWithPlaceholder()
          ? _value.day
          // ignore: cast_nullable_to_non_nullable
          : day as DateTime?,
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

extension $DayStatsCopyWith on DayStats {
  /// Returns a callable class that can be used as follows: `instanceOfDayStats.copyWith(...)` or like so:`instanceOfDayStats.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DayStatsCWProxy get copyWith => _$DayStatsCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DayStats _$DayStatsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DayStats', json, ($checkedConvert) {
      final val = DayStats(
        day: $checkedConvert(
          'day',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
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

Map<String, dynamic> _$DayStatsToJson(DayStats instance) => <String, dynamic>{
  'day': ?instance.day?.toIso8601String(),
  'favorites': ?instance.favorites,
  'inquiries': ?instance.inquiries,
  'phoneReveals': ?instance.phoneReveals,
  'views': ?instance.views,
};
