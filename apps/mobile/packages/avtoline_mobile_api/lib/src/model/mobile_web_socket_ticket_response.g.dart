// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_web_socket_ticket_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileWebSocketTicketResponseCWProxy {
  MobileWebSocketTicketResponse ticket(String? ticket);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileWebSocketTicketResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileWebSocketTicketResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileWebSocketTicketResponse call({String? ticket});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileWebSocketTicketResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileWebSocketTicketResponse.copyWith.fieldName(...)`
class _$MobileWebSocketTicketResponseCWProxyImpl
    implements _$MobileWebSocketTicketResponseCWProxy {
  const _$MobileWebSocketTicketResponseCWProxyImpl(this._value);

  final MobileWebSocketTicketResponse _value;

  @override
  MobileWebSocketTicketResponse ticket(String? ticket) => this(ticket: ticket);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileWebSocketTicketResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileWebSocketTicketResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileWebSocketTicketResponse call({
    Object? ticket = const $CopyWithPlaceholder(),
  }) {
    return MobileWebSocketTicketResponse(
      ticket: ticket == const $CopyWithPlaceholder()
          ? _value.ticket
          // ignore: cast_nullable_to_non_nullable
          : ticket as String?,
    );
  }
}

extension $MobileWebSocketTicketResponseCopyWith
    on MobileWebSocketTicketResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileWebSocketTicketResponse.copyWith(...)` or like so:`instanceOfMobileWebSocketTicketResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileWebSocketTicketResponseCWProxy get copyWith =>
      _$MobileWebSocketTicketResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileWebSocketTicketResponse _$MobileWebSocketTicketResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileWebSocketTicketResponse', json, ($checkedConvert) {
  final val = MobileWebSocketTicketResponse(
    ticket: $checkedConvert('ticket', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MobileWebSocketTicketResponseToJson(
  MobileWebSocketTicketResponse instance,
) => <String, dynamic>{'ticket': ?instance.ticket};
