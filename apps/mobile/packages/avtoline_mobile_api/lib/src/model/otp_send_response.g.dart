// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'otp_send_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$OtpSendResponseCWProxy {
  OtpSendResponse message(String? message);

  OtpSendResponse code(String? code);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `OtpSendResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// OtpSendResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  OtpSendResponse call({String? message, String? code});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfOtpSendResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfOtpSendResponse.copyWith.fieldName(...)`
class _$OtpSendResponseCWProxyImpl implements _$OtpSendResponseCWProxy {
  const _$OtpSendResponseCWProxyImpl(this._value);

  final OtpSendResponse _value;

  @override
  OtpSendResponse message(String? message) => this(message: message);

  @override
  OtpSendResponse code(String? code) => this(code: code);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `OtpSendResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// OtpSendResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  OtpSendResponse call({
    Object? message = const $CopyWithPlaceholder(),
    Object? code = const $CopyWithPlaceholder(),
  }) {
    return OtpSendResponse(
      message: message == const $CopyWithPlaceholder()
          ? _value.message
          // ignore: cast_nullable_to_non_nullable
          : message as String?,
      code: code == const $CopyWithPlaceholder()
          ? _value.code
          // ignore: cast_nullable_to_non_nullable
          : code as String?,
    );
  }
}

extension $OtpSendResponseCopyWith on OtpSendResponse {
  /// Returns a callable class that can be used as follows: `instanceOfOtpSendResponse.copyWith(...)` or like so:`instanceOfOtpSendResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$OtpSendResponseCWProxy get copyWith => _$OtpSendResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OtpSendResponse _$OtpSendResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OtpSendResponse', json, ($checkedConvert) {
      final val = OtpSendResponse(
        message: $checkedConvert('message', (v) => v as String?),
        code: $checkedConvert('code', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$OtpSendResponseToJson(OtpSendResponse instance) =>
    <String, dynamic>{'message': ?instance.message, 'code': ?instance.code};
