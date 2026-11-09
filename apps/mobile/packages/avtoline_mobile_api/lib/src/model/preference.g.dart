// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'preference.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$PreferenceCWProxy {
  Preference category(PreferenceCategoryEnum? category);

  Preference enabled(bool? enabled);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `Preference(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// Preference(...).copyWith(id: 12, name: "My name")
  /// ````
  Preference call({PreferenceCategoryEnum? category, bool? enabled});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfPreference.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfPreference.copyWith.fieldName(...)`
class _$PreferenceCWProxyImpl implements _$PreferenceCWProxy {
  const _$PreferenceCWProxyImpl(this._value);

  final Preference _value;

  @override
  Preference category(PreferenceCategoryEnum? category) =>
      this(category: category);

  @override
  Preference enabled(bool? enabled) => this(enabled: enabled);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `Preference(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// Preference(...).copyWith(id: 12, name: "My name")
  /// ````
  Preference call({
    Object? category = const $CopyWithPlaceholder(),
    Object? enabled = const $CopyWithPlaceholder(),
  }) {
    return Preference(
      category: category == const $CopyWithPlaceholder()
          ? _value.category
          // ignore: cast_nullable_to_non_nullable
          : category as PreferenceCategoryEnum?,
      enabled: enabled == const $CopyWithPlaceholder()
          ? _value.enabled
          // ignore: cast_nullable_to_non_nullable
          : enabled as bool?,
    );
  }
}

extension $PreferenceCopyWith on Preference {
  /// Returns a callable class that can be used as follows: `instanceOfPreference.copyWith(...)` or like so:`instanceOfPreference.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$PreferenceCWProxy get copyWith => _$PreferenceCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Preference _$PreferenceFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Preference', json, ($checkedConvert) {
      final val = Preference(
        category: $checkedConvert(
          'category',
          (v) => $enumDecodeNullable(_$PreferenceCategoryEnumEnumMap, v),
        ),
        enabled: $checkedConvert('enabled', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$PreferenceToJson(Preference instance) =>
    <String, dynamic>{
      'category': ?_$PreferenceCategoryEnumEnumMap[instance.category],
      'enabled': ?instance.enabled,
    };

const _$PreferenceCategoryEnumEnumMap = {
  PreferenceCategoryEnum.CAR_APPROVED: 'CAR_APPROVED',
  PreferenceCategoryEnum.CAR_REJECTED: 'CAR_REJECTED',
  PreferenceCategoryEnum.CAR_SOLD: 'CAR_SOLD',
  PreferenceCategoryEnum.INQUIRY_RECEIVED: 'INQUIRY_RECEIVED',
  PreferenceCategoryEnum.INQUIRY_REPLIED: 'INQUIRY_REPLIED',
  PreferenceCategoryEnum.DEALER_VERIFIED: 'DEALER_VERIFIED',
  PreferenceCategoryEnum.DEALER_PROFILE_CHANGE_APPROVED:
      'DEALER_PROFILE_CHANGE_APPROVED',
  PreferenceCategoryEnum.DEALER_VERIFICATION_REJECTED:
      'DEALER_VERIFICATION_REJECTED',
  PreferenceCategoryEnum.DEALER_DISABLED: 'DEALER_DISABLED',
  PreferenceCategoryEnum.SYSTEM: 'SYSTEM',
  PreferenceCategoryEnum.MODERATION: 'MODERATION',
  PreferenceCategoryEnum.LISTING_SUBMITTED: 'LISTING_SUBMITTED',
  PreferenceCategoryEnum.BUSINESS_APPROVED: 'BUSINESS_APPROVED',
  PreferenceCategoryEnum.BUSINESS_REJECTED: 'BUSINESS_REJECTED',
  PreferenceCategoryEnum.CUSTOMS_RATE_CHANGE: 'CUSTOMS_RATE_CHANGE',
  PreferenceCategoryEnum.WEEKLY_REPORT: 'WEEKLY_REPORT',
  PreferenceCategoryEnum.LISTING_DRAFT_EXPIRING: 'LISTING_DRAFT_EXPIRING',
  PreferenceCategoryEnum.TEAM_INVITATION: 'TEAM_INVITATION',
};
