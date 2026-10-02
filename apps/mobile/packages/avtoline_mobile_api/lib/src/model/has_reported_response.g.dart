// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'has_reported_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$HasReportedResponseCWProxy {
  HasReportedResponse reported(bool? reported);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `HasReportedResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// HasReportedResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  HasReportedResponse call({bool? reported});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfHasReportedResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfHasReportedResponse.copyWith.fieldName(...)`
class _$HasReportedResponseCWProxyImpl implements _$HasReportedResponseCWProxy {
  const _$HasReportedResponseCWProxyImpl(this._value);

  final HasReportedResponse _value;

  @override
  HasReportedResponse reported(bool? reported) => this(reported: reported);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `HasReportedResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// HasReportedResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  HasReportedResponse call({Object? reported = const $CopyWithPlaceholder()}) {
    return HasReportedResponse(
      reported: reported == const $CopyWithPlaceholder()
          ? _value.reported
          // ignore: cast_nullable_to_non_nullable
          : reported as bool?,
    );
  }
}

extension $HasReportedResponseCopyWith on HasReportedResponse {
  /// Returns a callable class that can be used as follows: `instanceOfHasReportedResponse.copyWith(...)` or like so:`instanceOfHasReportedResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$HasReportedResponseCWProxy get copyWith =>
      _$HasReportedResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

HasReportedResponse _$HasReportedResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('HasReportedResponse', json, ($checkedConvert) {
      final val = HasReportedResponse(
        reported: $checkedConvert('reported', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$HasReportedResponseToJson(
  HasReportedResponse instance,
) => <String, dynamic>{'reported': ?instance.reported};
