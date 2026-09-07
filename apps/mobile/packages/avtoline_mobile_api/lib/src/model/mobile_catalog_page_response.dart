//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/mobile_catalog_listing_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_catalog_page_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileCatalogPageResponse {
  /// Returns a new [MobileCatalogPageResponse] instance.
  MobileCatalogPageResponse({
    this.hasNextPage,

    this.items,

    this.page,

    this.size,

    this.totalItems,

    this.totalPages,
  });

  @JsonKey(name: r'hasNextPage', required: false, includeIfNull: false)
  final bool? hasNextPage;

  @JsonKey(name: r'items', required: false, includeIfNull: false)
  final List<MobileCatalogListingResponse>? items;

  @JsonKey(name: r'page', required: false, includeIfNull: false)
  final int? page;

  @JsonKey(name: r'size', required: false, includeIfNull: false)
  final int? size;

  @JsonKey(name: r'totalItems', required: false, includeIfNull: false)
  final int? totalItems;

  @JsonKey(name: r'totalPages', required: false, includeIfNull: false)
  final int? totalPages;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogPageResponse &&
          other.hasNextPage == hasNextPage &&
          other.items == items &&
          other.page == page &&
          other.size == size &&
          other.totalItems == totalItems &&
          other.totalPages == totalPages;

  @override
  int get hashCode =>
      hasNextPage.hashCode +
      items.hashCode +
      page.hashCode +
      size.hashCode +
      totalItems.hashCode +
      totalPages.hashCode;

  factory MobileCatalogPageResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileCatalogPageResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileCatalogPageResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
