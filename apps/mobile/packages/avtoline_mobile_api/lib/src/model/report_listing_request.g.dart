// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_listing_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportListingRequestCWProxy {
  ReportListingRequest message(String? message);

  ReportListingRequest reason(ReportListingRequestReasonEnum reason);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReportListingRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReportListingRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ReportListingRequest call({
    String? message,
    ReportListingRequestReasonEnum reason,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfReportListingRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfReportListingRequest.copyWith.fieldName(...)`
class _$ReportListingRequestCWProxyImpl
    implements _$ReportListingRequestCWProxy {
  const _$ReportListingRequestCWProxyImpl(this._value);

  final ReportListingRequest _value;

  @override
  ReportListingRequest message(String? message) => this(message: message);

  @override
  ReportListingRequest reason(ReportListingRequestReasonEnum reason) =>
      this(reason: reason);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReportListingRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReportListingRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ReportListingRequest call({
    Object? message = const $CopyWithPlaceholder(),
    Object? reason = const $CopyWithPlaceholder(),
  }) {
    return ReportListingRequest(
      message: message == const $CopyWithPlaceholder()
          ? _value.message
          // ignore: cast_nullable_to_non_nullable
          : message as String?,
      reason: reason == const $CopyWithPlaceholder()
          ? _value.reason
          // ignore: cast_nullable_to_non_nullable
          : reason as ReportListingRequestReasonEnum,
    );
  }
}

extension $ReportListingRequestCopyWith on ReportListingRequest {
  /// Returns a callable class that can be used as follows: `instanceOfReportListingRequest.copyWith(...)` or like so:`instanceOfReportListingRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportListingRequestCWProxy get copyWith =>
      _$ReportListingRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportListingRequest _$ReportListingRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportListingRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['reason']);
  final val = ReportListingRequest(
    message: $checkedConvert('message', (v) => v as String?),
    reason: $checkedConvert(
      'reason',
      (v) => $enumDecode(_$ReportListingRequestReasonEnumEnumMap, v),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReportListingRequestToJson(
  ReportListingRequest instance,
) => <String, dynamic>{
  'message': ?instance.message,
  'reason': _$ReportListingRequestReasonEnumEnumMap[instance.reason]!,
};

const _$ReportListingRequestReasonEnumEnumMap = {
  ReportListingRequestReasonEnum.SPAM: 'SPAM',
  ReportListingRequestReasonEnum.MISLEADING_PRICE: 'MISLEADING_PRICE',
  ReportListingRequestReasonEnum.ALREADY_SOLD: 'ALREADY_SOLD',
  ReportListingRequestReasonEnum.FRAUD: 'FRAUD',
  ReportListingRequestReasonEnum.INAPPROPRIATE_CONTENT: 'INAPPROPRIATE_CONTENT',
  ReportListingRequestReasonEnum.DUPLICATE_LISTING: 'DUPLICATE_LISTING',
  ReportListingRequestReasonEnum.WRONG_CATEGORY: 'WRONG_CATEGORY',
  ReportListingRequestReasonEnum.OTHER: 'OTHER',
};
