// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customs_duty_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$CustomsDutyRequestCWProxy {
  CustomsDutyRequest engineSize(int? engineSize);

  CustomsDutyRequest fuelType(CustomsDutyRequestFuelTypeEnum fuelType);

  CustomsDutyRequest origin(CustomsDutyRequestOriginEnum? origin);

  CustomsDutyRequest price(num price);

  CustomsDutyRequest priceCurrency(
    CustomsDutyRequestPriceCurrencyEnum? priceCurrency,
  );

  CustomsDutyRequest year(int year);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CustomsDutyRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CustomsDutyRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  CustomsDutyRequest call({
    int? engineSize,
    CustomsDutyRequestFuelTypeEnum fuelType,
    CustomsDutyRequestOriginEnum? origin,
    num price,
    CustomsDutyRequestPriceCurrencyEnum? priceCurrency,
    int year,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfCustomsDutyRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfCustomsDutyRequest.copyWith.fieldName(...)`
class _$CustomsDutyRequestCWProxyImpl implements _$CustomsDutyRequestCWProxy {
  const _$CustomsDutyRequestCWProxyImpl(this._value);

  final CustomsDutyRequest _value;

  @override
  CustomsDutyRequest engineSize(int? engineSize) =>
      this(engineSize: engineSize);

  @override
  CustomsDutyRequest fuelType(CustomsDutyRequestFuelTypeEnum fuelType) =>
      this(fuelType: fuelType);

  @override
  CustomsDutyRequest origin(CustomsDutyRequestOriginEnum? origin) =>
      this(origin: origin);

  @override
  CustomsDutyRequest price(num price) => this(price: price);

  @override
  CustomsDutyRequest priceCurrency(
    CustomsDutyRequestPriceCurrencyEnum? priceCurrency,
  ) => this(priceCurrency: priceCurrency);

  @override
  CustomsDutyRequest year(int year) => this(year: year);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `CustomsDutyRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// CustomsDutyRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  CustomsDutyRequest call({
    Object? engineSize = const $CopyWithPlaceholder(),
    Object? fuelType = const $CopyWithPlaceholder(),
    Object? origin = const $CopyWithPlaceholder(),
    Object? price = const $CopyWithPlaceholder(),
    Object? priceCurrency = const $CopyWithPlaceholder(),
    Object? year = const $CopyWithPlaceholder(),
  }) {
    return CustomsDutyRequest(
      engineSize: engineSize == const $CopyWithPlaceholder()
          ? _value.engineSize
          // ignore: cast_nullable_to_non_nullable
          : engineSize as int?,
      fuelType: fuelType == const $CopyWithPlaceholder()
          ? _value.fuelType
          // ignore: cast_nullable_to_non_nullable
          : fuelType as CustomsDutyRequestFuelTypeEnum,
      origin: origin == const $CopyWithPlaceholder()
          ? _value.origin
          // ignore: cast_nullable_to_non_nullable
          : origin as CustomsDutyRequestOriginEnum?,
      price: price == const $CopyWithPlaceholder()
          ? _value.price
          // ignore: cast_nullable_to_non_nullable
          : price as num,
      priceCurrency: priceCurrency == const $CopyWithPlaceholder()
          ? _value.priceCurrency
          // ignore: cast_nullable_to_non_nullable
          : priceCurrency as CustomsDutyRequestPriceCurrencyEnum?,
      year: year == const $CopyWithPlaceholder()
          ? _value.year
          // ignore: cast_nullable_to_non_nullable
          : year as int,
    );
  }
}

extension $CustomsDutyRequestCopyWith on CustomsDutyRequest {
  /// Returns a callable class that can be used as follows: `instanceOfCustomsDutyRequest.copyWith(...)` or like so:`instanceOfCustomsDutyRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$CustomsDutyRequestCWProxy get copyWith =>
      _$CustomsDutyRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CustomsDutyRequest _$CustomsDutyRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CustomsDutyRequest', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['fuelType', 'price', 'year']);
      final val = CustomsDutyRequest(
        engineSize: $checkedConvert('engineSize', (v) => (v as num?)?.toInt()),
        fuelType: $checkedConvert(
          'fuelType',
          (v) => $enumDecode(_$CustomsDutyRequestFuelTypeEnumEnumMap, v),
        ),
        origin: $checkedConvert(
          'origin',
          (v) => $enumDecodeNullable(_$CustomsDutyRequestOriginEnumEnumMap, v),
        ),
        price: $checkedConvert('price', (v) => v as num),
        priceCurrency: $checkedConvert(
          'priceCurrency',
          (v) => $enumDecodeNullable(
            _$CustomsDutyRequestPriceCurrencyEnumEnumMap,
            v,
          ),
        ),
        year: $checkedConvert('year', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$CustomsDutyRequestToJson(CustomsDutyRequest instance) =>
    <String, dynamic>{
      'engineSize': ?instance.engineSize,
      'fuelType': _$CustomsDutyRequestFuelTypeEnumEnumMap[instance.fuelType]!,
      'origin': ?_$CustomsDutyRequestOriginEnumEnumMap[instance.origin],
      'price': instance.price,
      'priceCurrency':
          ?_$CustomsDutyRequestPriceCurrencyEnumEnumMap[instance.priceCurrency],
      'year': instance.year,
    };

const _$CustomsDutyRequestFuelTypeEnumEnumMap = {
  CustomsDutyRequestFuelTypeEnum.GASOLINE: 'GASOLINE',
  CustomsDutyRequestFuelTypeEnum.DIESEL: 'DIESEL',
  CustomsDutyRequestFuelTypeEnum.ELECTRIC: 'ELECTRIC',
  CustomsDutyRequestFuelTypeEnum.HYBRID: 'HYBRID',
  CustomsDutyRequestFuelTypeEnum.PLUG_IN_HYBRID: 'PLUG_IN_HYBRID',
  CustomsDutyRequestFuelTypeEnum.LPG: 'LPG',
  CustomsDutyRequestFuelTypeEnum.CNG: 'CNG',
};

const _$CustomsDutyRequestOriginEnumEnumMap = {
  CustomsDutyRequestOriginEnum.OTHER: 'OTHER',
  CustomsDutyRequestOriginEnum.FREE_TRADE: 'FREE_TRADE',
};

const _$CustomsDutyRequestPriceCurrencyEnumEnumMap = {
  CustomsDutyRequestPriceCurrencyEnum.AZN: 'AZN',
  CustomsDutyRequestPriceCurrencyEnum.USD: 'USD',
  CustomsDutyRequestPriceCurrencyEnum.EUR: 'EUR',
};
