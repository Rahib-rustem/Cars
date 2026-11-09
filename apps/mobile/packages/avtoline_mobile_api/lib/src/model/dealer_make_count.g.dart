// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dealer_make_count.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DealerMakeCountCWProxy {
  DealerMakeCount count(int? count);

  DealerMakeCount make(String? make);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DealerMakeCount(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DealerMakeCount(...).copyWith(id: 12, name: "My name")
  /// ````
  DealerMakeCount call({int? count, String? make});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDealerMakeCount.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDealerMakeCount.copyWith.fieldName(...)`
class _$DealerMakeCountCWProxyImpl implements _$DealerMakeCountCWProxy {
  const _$DealerMakeCountCWProxyImpl(this._value);

  final DealerMakeCount _value;

  @override
  DealerMakeCount count(int? count) => this(count: count);

  @override
  DealerMakeCount make(String? make) => this(make: make);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DealerMakeCount(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DealerMakeCount(...).copyWith(id: 12, name: "My name")
  /// ````
  DealerMakeCount call({
    Object? count = const $CopyWithPlaceholder(),
    Object? make = const $CopyWithPlaceholder(),
  }) {
    return DealerMakeCount(
      count: count == const $CopyWithPlaceholder()
          ? _value.count
          // ignore: cast_nullable_to_non_nullable
          : count as int?,
      make: make == const $CopyWithPlaceholder()
          ? _value.make
          // ignore: cast_nullable_to_non_nullable
          : make as String?,
    );
  }
}

extension $DealerMakeCountCopyWith on DealerMakeCount {
  /// Returns a callable class that can be used as follows: `instanceOfDealerMakeCount.copyWith(...)` or like so:`instanceOfDealerMakeCount.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DealerMakeCountCWProxy get copyWith => _$DealerMakeCountCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DealerMakeCount _$DealerMakeCountFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DealerMakeCount', json, ($checkedConvert) {
      final val = DealerMakeCount(
        count: $checkedConvert('count', (v) => (v as num?)?.toInt()),
        make: $checkedConvert('make', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$DealerMakeCountToJson(DealerMakeCount instance) =>
    <String, dynamic>{'count': ?instance.count, 'make': ?instance.make};
