//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'bulk_listing_item.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BulkListingItem {
  /// Returns a new [BulkListingItem] instance.
  BulkListingItem({
    this.errorCode,

    this.id,

    this.newPrice,

    this.ok,

    this.params,
  });

  @JsonKey(name: r'errorCode', required: false, includeIfNull: false)
  final String? errorCode;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'newPrice', required: false, includeIfNull: false)
  final num? newPrice;

  @JsonKey(name: r'ok', required: false, includeIfNull: false)
  final bool? ok;

  @JsonKey(name: r'params', required: false, includeIfNull: false)
  final Map<String, Object>? params;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BulkListingItem &&
          other.errorCode == errorCode &&
          other.id == id &&
          other.newPrice == newPrice &&
          other.ok == ok &&
          other.params == params;

  @override
  int get hashCode =>
      errorCode.hashCode +
      id.hashCode +
      newPrice.hashCode +
      ok.hashCode +
      params.hashCode;

  factory BulkListingItem.fromJson(Map<String, dynamic> json) =>
      _$BulkListingItemFromJson(json);

  Map<String, dynamic> toJson() => _$BulkListingItemToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
