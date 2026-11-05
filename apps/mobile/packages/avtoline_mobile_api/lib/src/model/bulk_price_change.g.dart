// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bulk_price_change.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$BulkPriceChangeCWProxy {
  BulkPriceChange mode(BulkPriceChangeModeEnum mode);

  BulkPriceChange value(num value);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkPriceChange(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkPriceChange(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkPriceChange call({BulkPriceChangeModeEnum mode, num value});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfBulkPriceChange.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfBulkPriceChange.copyWith.fieldName(...)`
class _$BulkPriceChangeCWProxyImpl implements _$BulkPriceChangeCWProxy {
  const _$BulkPriceChangeCWProxyImpl(this._value);

  final BulkPriceChange _value;

  @override
  BulkPriceChange mode(BulkPriceChangeModeEnum mode) => this(mode: mode);

  @override
  BulkPriceChange value(num value) => this(value: value);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `BulkPriceChange(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// BulkPriceChange(...).copyWith(id: 12, name: "My name")
  /// ````
  BulkPriceChange call({
    Object? mode = const $CopyWithPlaceholder(),
    Object? value = const $CopyWithPlaceholder(),
  }) {
    return BulkPriceChange(
      mode: mode == const $CopyWithPlaceholder()
          ? _value.mode
          // ignore: cast_nullable_to_non_nullable
          : mode as BulkPriceChangeModeEnum,
      value: value == const $CopyWithPlaceholder()
          ? _value.value
          // ignore: cast_nullable_to_non_nullable
          : value as num,
    );
  }
}

extension $BulkPriceChangeCopyWith on BulkPriceChange {
  /// Returns a callable class that can be used as follows: `instanceOfBulkPriceChange.copyWith(...)` or like so:`instanceOfBulkPriceChange.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$BulkPriceChangeCWProxy get copyWith => _$BulkPriceChangeCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BulkPriceChange _$BulkPriceChangeFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BulkPriceChange', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['mode', 'value']);
      final val = BulkPriceChange(
        mode: $checkedConvert(
          'mode',
          (v) => $enumDecode(_$BulkPriceChangeModeEnumEnumMap, v),
        ),
        value: $checkedConvert('value', (v) => v as num),
      );
      return val;
    });

Map<String, dynamic> _$BulkPriceChangeToJson(BulkPriceChange instance) =>
    <String, dynamic>{
      'mode': _$BulkPriceChangeModeEnumEnumMap[instance.mode]!,
      'value': instance.value,
    };

const _$BulkPriceChangeModeEnumEnumMap = {
  BulkPriceChangeModeEnum.PERCENT: 'PERCENT',
  BulkPriceChangeModeEnum.AMOUNT: 'AMOUNT',
};
