//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/sort_object.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'pageable_object.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PageableObject {
  /// Returns a new [PageableObject] instance.
  PageableObject({
    this.offset,

    this.pageNumber,

    this.pageSize,

    this.paged,

    this.sort,

    this.unpaged,
  });

  @JsonKey(name: r'offset', required: false, includeIfNull: false)
  final int? offset;

  @JsonKey(name: r'pageNumber', required: false, includeIfNull: false)
  final int? pageNumber;

  @JsonKey(name: r'pageSize', required: false, includeIfNull: false)
  final int? pageSize;

  @JsonKey(name: r'paged', required: false, includeIfNull: false)
  final bool? paged;

  @JsonKey(name: r'sort', required: false, includeIfNull: false)
  final SortObject? sort;

  @JsonKey(name: r'unpaged', required: false, includeIfNull: false)
  final bool? unpaged;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PageableObject &&
          other.offset == offset &&
          other.pageNumber == pageNumber &&
          other.pageSize == pageSize &&
          other.paged == paged &&
          other.sort == sort &&
          other.unpaged == unpaged;

  @override
  int get hashCode =>
      offset.hashCode +
      pageNumber.hashCode +
      pageSize.hashCode +
      paged.hashCode +
      sort.hashCode +
      unpaged.hashCode;

  factory PageableObject.fromJson(Map<String, dynamic> json) =>
      _$PageableObjectFromJson(json);

  Map<String, dynamic> toJson() => _$PageableObjectToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
