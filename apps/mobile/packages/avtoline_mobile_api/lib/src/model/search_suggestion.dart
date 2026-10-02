//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'search_suggestion.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SearchSuggestion {
  /// Returns a new [SearchSuggestion] instance.
  SearchSuggestion({
    this.count,

    this.label,

    this.makeName,

    this.modelName,

    this.path,
  });

  @JsonKey(name: r'count', required: false, includeIfNull: false)
  final int? count;

  @JsonKey(name: r'label', required: false, includeIfNull: false)
  final String? label;

  @JsonKey(name: r'makeName', required: false, includeIfNull: false)
  final String? makeName;

  @JsonKey(name: r'modelName', required: false, includeIfNull: false)
  final String? modelName;

  @JsonKey(name: r'path', required: false, includeIfNull: false)
  final String? path;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SearchSuggestion &&
          other.count == count &&
          other.label == label &&
          other.makeName == makeName &&
          other.modelName == modelName &&
          other.path == path;

  @override
  int get hashCode =>
      count.hashCode +
      label.hashCode +
      makeName.hashCode +
      modelName.hashCode +
      path.hashCode;

  factory SearchSuggestion.fromJson(Map<String, dynamic> json) =>
      _$SearchSuggestionFromJson(json);

  Map<String, dynamic> toJson() => _$SearchSuggestionToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
