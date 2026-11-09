// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_dealer_inquiry_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$UpdateDealerInquiryRequestCWProxy {
  UpdateDealerInquiryRequest dealerNote(String? dealerNote);

  UpdateDealerInquiryRequest dealerStatus(
    UpdateDealerInquiryRequestDealerStatusEnum? dealerStatus,
  );

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `UpdateDealerInquiryRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// UpdateDealerInquiryRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  UpdateDealerInquiryRequest call({
    String? dealerNote,
    UpdateDealerInquiryRequestDealerStatusEnum? dealerStatus,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfUpdateDealerInquiryRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfUpdateDealerInquiryRequest.copyWith.fieldName(...)`
class _$UpdateDealerInquiryRequestCWProxyImpl
    implements _$UpdateDealerInquiryRequestCWProxy {
  const _$UpdateDealerInquiryRequestCWProxyImpl(this._value);

  final UpdateDealerInquiryRequest _value;

  @override
  UpdateDealerInquiryRequest dealerNote(String? dealerNote) =>
      this(dealerNote: dealerNote);

  @override
  UpdateDealerInquiryRequest dealerStatus(
    UpdateDealerInquiryRequestDealerStatusEnum? dealerStatus,
  ) => this(dealerStatus: dealerStatus);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `UpdateDealerInquiryRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// UpdateDealerInquiryRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  UpdateDealerInquiryRequest call({
    Object? dealerNote = const $CopyWithPlaceholder(),
    Object? dealerStatus = const $CopyWithPlaceholder(),
  }) {
    return UpdateDealerInquiryRequest(
      dealerNote: dealerNote == const $CopyWithPlaceholder()
          ? _value.dealerNote
          // ignore: cast_nullable_to_non_nullable
          : dealerNote as String?,
      dealerStatus: dealerStatus == const $CopyWithPlaceholder()
          ? _value.dealerStatus
          // ignore: cast_nullable_to_non_nullable
          : dealerStatus as UpdateDealerInquiryRequestDealerStatusEnum?,
    );
  }
}

extension $UpdateDealerInquiryRequestCopyWith on UpdateDealerInquiryRequest {
  /// Returns a callable class that can be used as follows: `instanceOfUpdateDealerInquiryRequest.copyWith(...)` or like so:`instanceOfUpdateDealerInquiryRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$UpdateDealerInquiryRequestCWProxy get copyWith =>
      _$UpdateDealerInquiryRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateDealerInquiryRequest _$UpdateDealerInquiryRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateDealerInquiryRequest', json, ($checkedConvert) {
  final val = UpdateDealerInquiryRequest(
    dealerNote: $checkedConvert('dealerNote', (v) => v as String?),
    dealerStatus: $checkedConvert(
      'dealerStatus',
      (v) => $enumDecodeNullable(
        _$UpdateDealerInquiryRequestDealerStatusEnumEnumMap,
        v,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$UpdateDealerInquiryRequestToJson(
  UpdateDealerInquiryRequest instance,
) => <String, dynamic>{
  'dealerNote': ?instance.dealerNote,
  'dealerStatus':
      ?_$UpdateDealerInquiryRequestDealerStatusEnumEnumMap[instance
          .dealerStatus],
};

const _$UpdateDealerInquiryRequestDealerStatusEnumEnumMap = {
  UpdateDealerInquiryRequestDealerStatusEnum.NEW: 'NEW',
  UpdateDealerInquiryRequestDealerStatusEnum.CONTACTED: 'CONTACTED',
  UpdateDealerInquiryRequestDealerStatusEnum.NEGOTIATING: 'NEGOTIATING',
  UpdateDealerInquiryRequestDealerStatusEnum.SOLD: 'SOLD',
  UpdateDealerInquiryRequestDealerStatusEnum.CLOSED: 'CLOSED',
};
