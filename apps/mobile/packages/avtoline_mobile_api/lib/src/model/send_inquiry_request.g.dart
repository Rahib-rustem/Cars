// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'send_inquiry_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$SendInquiryRequestCWProxy {
  SendInquiryRequest message(String message);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `SendInquiryRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// SendInquiryRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  SendInquiryRequest call({String message});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfSendInquiryRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfSendInquiryRequest.copyWith.fieldName(...)`
class _$SendInquiryRequestCWProxyImpl implements _$SendInquiryRequestCWProxy {
  const _$SendInquiryRequestCWProxyImpl(this._value);

  final SendInquiryRequest _value;

  @override
  SendInquiryRequest message(String message) => this(message: message);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `SendInquiryRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// SendInquiryRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  SendInquiryRequest call({Object? message = const $CopyWithPlaceholder()}) {
    return SendInquiryRequest(
      message: message == const $CopyWithPlaceholder()
          ? _value.message
          // ignore: cast_nullable_to_non_nullable
          : message as String,
    );
  }
}

extension $SendInquiryRequestCopyWith on SendInquiryRequest {
  /// Returns a callable class that can be used as follows: `instanceOfSendInquiryRequest.copyWith(...)` or like so:`instanceOfSendInquiryRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$SendInquiryRequestCWProxy get copyWith =>
      _$SendInquiryRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SendInquiryRequest _$SendInquiryRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SendInquiryRequest', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['message']);
      final val = SendInquiryRequest(
        message: $checkedConvert('message', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$SendInquiryRequestToJson(SendInquiryRequest instance) =>
    <String, dynamic>{'message': instance.message};
