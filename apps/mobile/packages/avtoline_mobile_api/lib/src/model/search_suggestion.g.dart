// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'search_suggestion.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$SearchSuggestionCWProxy {
  SearchSuggestion count(int? count);

  SearchSuggestion label(String? label);

  SearchSuggestion makeName(String? makeName);

  SearchSuggestion modelName(String? modelName);

  SearchSuggestion path(String? path);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `SearchSuggestion(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// SearchSuggestion(...).copyWith(id: 12, name: "My name")
  /// ````
  SearchSuggestion call({
    int? count,
    String? label,
    String? makeName,
    String? modelName,
    String? path,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfSearchSuggestion.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfSearchSuggestion.copyWith.fieldName(...)`
class _$SearchSuggestionCWProxyImpl implements _$SearchSuggestionCWProxy {
  const _$SearchSuggestionCWProxyImpl(this._value);

  final SearchSuggestion _value;

  @override
  SearchSuggestion count(int? count) => this(count: count);

  @override
  SearchSuggestion label(String? label) => this(label: label);

  @override
  SearchSuggestion makeName(String? makeName) => this(makeName: makeName);

  @override
  SearchSuggestion modelName(String? modelName) => this(modelName: modelName);

  @override
  SearchSuggestion path(String? path) => this(path: path);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `SearchSuggestion(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// SearchSuggestion(...).copyWith(id: 12, name: "My name")
  /// ````
  SearchSuggestion call({
    Object? count = const $CopyWithPlaceholder(),
    Object? label = const $CopyWithPlaceholder(),
    Object? makeName = const $CopyWithPlaceholder(),
    Object? modelName = const $CopyWithPlaceholder(),
    Object? path = const $CopyWithPlaceholder(),
  }) {
    return SearchSuggestion(
      count: count == const $CopyWithPlaceholder()
          ? _value.count
          // ignore: cast_nullable_to_non_nullable
          : count as int?,
      label: label == const $CopyWithPlaceholder()
          ? _value.label
          // ignore: cast_nullable_to_non_nullable
          : label as String?,
      makeName: makeName == const $CopyWithPlaceholder()
          ? _value.makeName
          // ignore: cast_nullable_to_non_nullable
          : makeName as String?,
      modelName: modelName == const $CopyWithPlaceholder()
          ? _value.modelName
          // ignore: cast_nullable_to_non_nullable
          : modelName as String?,
      path: path == const $CopyWithPlaceholder()
          ? _value.path
          // ignore: cast_nullable_to_non_nullable
          : path as String?,
    );
  }
}

extension $SearchSuggestionCopyWith on SearchSuggestion {
  /// Returns a callable class that can be used as follows: `instanceOfSearchSuggestion.copyWith(...)` or like so:`instanceOfSearchSuggestion.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$SearchSuggestionCWProxy get copyWith => _$SearchSuggestionCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SearchSuggestion _$SearchSuggestionFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SearchSuggestion', json, ($checkedConvert) {
      final val = SearchSuggestion(
        count: $checkedConvert('count', (v) => (v as num?)?.toInt()),
        label: $checkedConvert('label', (v) => v as String?),
        makeName: $checkedConvert('makeName', (v) => v as String?),
        modelName: $checkedConvert('modelName', (v) => v as String?),
        path: $checkedConvert('path', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$SearchSuggestionToJson(SearchSuggestion instance) =>
    <String, dynamic>{
      'count': ?instance.count,
      'label': ?instance.label,
      'makeName': ?instance.makeName,
      'modelName': ?instance.modelName,
      'path': ?instance.path,
    };
