//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/pageable_object.dart';
import 'package:avtoline_mobile_api/src/model/mobile_dashboard_listing_response.dart';
import 'package:avtoline_mobile_api/src/model/sort_object.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'page_mobile_dashboard_listing_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PageMobileDashboardListingResponse {
  /// Returns a new [PageMobileDashboardListingResponse] instance.
  PageMobileDashboardListingResponse({
    this.totalElements,

    this.totalPages,

    this.pageable,

    this.numberOfElements,

    this.first,

    this.last,

    this.size,

    this.content,

    this.number,

    this.sort,

    this.empty,
  });

  @JsonKey(name: r'totalElements', required: false, includeIfNull: false)
  final int? totalElements;

  @JsonKey(name: r'totalPages', required: false, includeIfNull: false)
  final int? totalPages;

  @JsonKey(name: r'pageable', required: false, includeIfNull: false)
  final PageableObject? pageable;

  @JsonKey(name: r'numberOfElements', required: false, includeIfNull: false)
  final int? numberOfElements;

  @JsonKey(name: r'first', required: false, includeIfNull: false)
  final bool? first;

  @JsonKey(name: r'last', required: false, includeIfNull: false)
  final bool? last;

  @JsonKey(name: r'size', required: false, includeIfNull: false)
  final int? size;

  @JsonKey(name: r'content', required: false, includeIfNull: false)
  final List<MobileDashboardListingResponse>? content;

  @JsonKey(name: r'number', required: false, includeIfNull: false)
  final int? number;

  @JsonKey(name: r'sort', required: false, includeIfNull: false)
  final SortObject? sort;

  @JsonKey(name: r'empty', required: false, includeIfNull: false)
  final bool? empty;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PageMobileDashboardListingResponse &&
          other.totalElements == totalElements &&
          other.totalPages == totalPages &&
          other.pageable == pageable &&
          other.numberOfElements == numberOfElements &&
          other.first == first &&
          other.last == last &&
          other.size == size &&
          other.content == content &&
          other.number == number &&
          other.sort == sort &&
          other.empty == empty;

  @override
  int get hashCode =>
      totalElements.hashCode +
      totalPages.hashCode +
      pageable.hashCode +
      numberOfElements.hashCode +
      first.hashCode +
      last.hashCode +
      size.hashCode +
      content.hashCode +
      number.hashCode +
      sort.hashCode +
      empty.hashCode;

  factory PageMobileDashboardListingResponse.fromJson(
    Map<String, dynamic> json,
  ) => _$PageMobileDashboardListingResponseFromJson(json);

  Map<String, dynamic> toJson() =>
      _$PageMobileDashboardListingResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
