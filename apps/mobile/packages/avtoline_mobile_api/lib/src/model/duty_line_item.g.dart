// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'duty_line_item.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DutyLineItemCWProxy {
  DutyLineItem code(String? code);

  DutyLineItem name(String? name);

  DutyLineItem value(num? value);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DutyLineItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DutyLineItem(...).copyWith(id: 12, name: "My name")
  /// ````
  DutyLineItem call({String? code, String? name, num? value});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDutyLineItem.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDutyLineItem.copyWith.fieldName(...)`
class _$DutyLineItemCWProxyImpl implements _$DutyLineItemCWProxy {
  const _$DutyLineItemCWProxyImpl(this._value);

  final DutyLineItem _value;

  @override
  DutyLineItem code(String? code) => this(code: code);

  @override
  DutyLineItem name(String? name) => this(name: name);

  @override
  DutyLineItem value(num? value) => this(value: value);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DutyLineItem(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DutyLineItem(...).copyWith(id: 12, name: "My name")
  /// ````
  DutyLineItem call({
    Object? code = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? value = const $CopyWithPlaceholder(),
  }) {
    return DutyLineItem(
      code: code == const $CopyWithPlaceholder()
          ? _value.code
          // ignore: cast_nullable_to_non_nullable
          : code as String?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      value: value == const $CopyWithPlaceholder()
          ? _value.value
          // ignore: cast_nullable_to_non_nullable
          : value as num?,
    );
  }
}

extension $DutyLineItemCopyWith on DutyLineItem {
  /// Returns a callable class that can be used as follows: `instanceOfDutyLineItem.copyWith(...)` or like so:`instanceOfDutyLineItem.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DutyLineItemCWProxy get copyWith => _$DutyLineItemCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DutyLineItem _$DutyLineItemFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DutyLineItem', json, ($checkedConvert) {
      final val = DutyLineItem(
        code: $checkedConvert('code', (v) => v as String?),
        name: $checkedConvert('name', (v) => v as String?),
        value: $checkedConvert('value', (v) => v as num?),
      );
      return val;
    });

Map<String, dynamic> _$DutyLineItemToJson(DutyLineItem instance) =>
    <String, dynamic>{
      'code': ?instance.code,
      'name': ?instance.name,
      'value': ?instance.value,
    };
