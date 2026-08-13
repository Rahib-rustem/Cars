// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'favorite_status_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$FavoriteStatusResponseCWProxy {
  FavoriteStatusResponse favorited(bool? favorited);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `FavoriteStatusResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// FavoriteStatusResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  FavoriteStatusResponse call({bool? favorited});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfFavoriteStatusResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfFavoriteStatusResponse.copyWith.fieldName(...)`
class _$FavoriteStatusResponseCWProxyImpl
    implements _$FavoriteStatusResponseCWProxy {
  const _$FavoriteStatusResponseCWProxyImpl(this._value);

  final FavoriteStatusResponse _value;

  @override
  FavoriteStatusResponse favorited(bool? favorited) =>
      this(favorited: favorited);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `FavoriteStatusResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// FavoriteStatusResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  FavoriteStatusResponse call({
    Object? favorited = const $CopyWithPlaceholder(),
  }) {
    return FavoriteStatusResponse(
      favorited: favorited == const $CopyWithPlaceholder()
          ? _value.favorited
          // ignore: cast_nullable_to_non_nullable
          : favorited as bool?,
    );
  }
}

extension $FavoriteStatusResponseCopyWith on FavoriteStatusResponse {
  /// Returns a callable class that can be used as follows: `instanceOfFavoriteStatusResponse.copyWith(...)` or like so:`instanceOfFavoriteStatusResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$FavoriteStatusResponseCWProxy get copyWith =>
      _$FavoriteStatusResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FavoriteStatusResponse _$FavoriteStatusResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FavoriteStatusResponse', json, ($checkedConvert) {
  final val = FavoriteStatusResponse(
    favorited: $checkedConvert('favorited', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$FavoriteStatusResponseToJson(
  FavoriteStatusResponse instance,
) => <String, dynamic>{'favorited': ?instance.favorited};
