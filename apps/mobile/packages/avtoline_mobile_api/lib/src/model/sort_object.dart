//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'sort_object.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SortObject {
  /// Returns a new [SortObject] instance.
  SortObject({this.empty, this.sorted, this.unsorted});

  @JsonKey(name: r'empty', required: false, includeIfNull: false)
  final bool? empty;

  @JsonKey(name: r'sorted', required: false, includeIfNull: false)
  final bool? sorted;

  @JsonKey(name: r'unsorted', required: false, includeIfNull: false)
  final bool? unsorted;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SortObject &&
          other.empty == empty &&
          other.sorted == sorted &&
          other.unsorted == unsorted;

  @override
  int get hashCode => empty.hashCode + sorted.hashCode + unsorted.hashCode;

  factory SortObject.fromJson(Map<String, dynamic> json) =>
      _$SortObjectFromJson(json);

  Map<String, dynamic> toJson() => _$SortObjectToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
