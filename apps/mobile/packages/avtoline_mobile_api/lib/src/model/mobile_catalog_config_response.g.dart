// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_catalog_config_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileCatalogConfigResponseCWProxy {
  MobileCatalogConfigResponse orderListingsEnabled(bool? orderListingsEnabled);

  MobileCatalogConfigResponse showroomProgramEnabled(
    bool? showroomProgramEnabled,
  );

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileCatalogConfigResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileCatalogConfigResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileCatalogConfigResponse call({
    bool? orderListingsEnabled,
    bool? showroomProgramEnabled,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileCatalogConfigResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileCatalogConfigResponse.copyWith.fieldName(...)`
class _$MobileCatalogConfigResponseCWProxyImpl
    implements _$MobileCatalogConfigResponseCWProxy {
  const _$MobileCatalogConfigResponseCWProxyImpl(this._value);

  final MobileCatalogConfigResponse _value;

  @override
  MobileCatalogConfigResponse orderListingsEnabled(
    bool? orderListingsEnabled,
  ) => this(orderListingsEnabled: orderListingsEnabled);

  @override
  MobileCatalogConfigResponse showroomProgramEnabled(
    bool? showroomProgramEnabled,
  ) => this(showroomProgramEnabled: showroomProgramEnabled);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileCatalogConfigResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileCatalogConfigResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileCatalogConfigResponse call({
    Object? orderListingsEnabled = const $CopyWithPlaceholder(),
    Object? showroomProgramEnabled = const $CopyWithPlaceholder(),
  }) {
    return MobileCatalogConfigResponse(
      orderListingsEnabled: orderListingsEnabled == const $CopyWithPlaceholder()
          ? _value.orderListingsEnabled
          // ignore: cast_nullable_to_non_nullable
          : orderListingsEnabled as bool?,
      showroomProgramEnabled:
          showroomProgramEnabled == const $CopyWithPlaceholder()
          ? _value.showroomProgramEnabled
          // ignore: cast_nullable_to_non_nullable
          : showroomProgramEnabled as bool?,
    );
  }
}

extension $MobileCatalogConfigResponseCopyWith on MobileCatalogConfigResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileCatalogConfigResponse.copyWith(...)` or like so:`instanceOfMobileCatalogConfigResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileCatalogConfigResponseCWProxy get copyWith =>
      _$MobileCatalogConfigResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileCatalogConfigResponse _$MobileCatalogConfigResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileCatalogConfigResponse', json, ($checkedConvert) {
  final val = MobileCatalogConfigResponse(
    orderListingsEnabled: $checkedConvert(
      'orderListingsEnabled',
      (v) => v as bool?,
    ),
    showroomProgramEnabled: $checkedConvert(
      'showroomProgramEnabled',
      (v) => v as bool?,
    ),
  );
  return val;
});

Map<String, dynamic> _$MobileCatalogConfigResponseToJson(
  MobileCatalogConfigResponse instance,
) => <String, dynamic>{
  'orderListingsEnabled': ?instance.orderListingsEnabled,
  'showroomProgramEnabled': ?instance.showroomProgramEnabled,
};
