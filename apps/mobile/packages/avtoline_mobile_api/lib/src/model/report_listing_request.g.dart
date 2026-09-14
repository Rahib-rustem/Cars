// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_listing_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportListingRequestCWProxy {
  ReportListingRequest message(String message);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReportListingRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReportListingRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ReportListingRequest call({String message});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfReportListingRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfReportListingRequest.copyWith.fieldName(...)`
class _$ReportListingRequestCWProxyImpl
    implements _$ReportListingRequestCWProxy {
  const _$ReportListingRequestCWProxyImpl(this._value);

  final ReportListingRequest _value;

  @override
  ReportListingRequest message(String message) => this(message: message);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ReportListingRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ReportListingRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ReportListingRequest call({Object? message = const $CopyWithPlaceholder()}) {
    return ReportListingRequest(
      message: message == const $CopyWithPlaceholder()
          ? _value.message
          // ignore: cast_nullable_to_non_nullable
          : message as String,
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
  $checkKeys(json, requiredKeys: const ['message']);
  final val = ReportListingRequest(
    message: $checkedConvert('message', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ReportListingRequestToJson(
  ReportListingRequest instance,
) => <String, dynamic>{'message': instance.message};
