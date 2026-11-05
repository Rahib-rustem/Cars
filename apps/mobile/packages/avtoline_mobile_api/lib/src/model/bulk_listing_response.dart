//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/bulk_listing_item.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'bulk_listing_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BulkListingResponse {
  /// Returns a new [BulkListingResponse] instance.
  BulkListingResponse({this.failedCount, this.okCount, this.results});

  @JsonKey(name: r'failedCount', required: false, includeIfNull: false)
  final int? failedCount;

  @JsonKey(name: r'okCount', required: false, includeIfNull: false)
  final int? okCount;

  @JsonKey(name: r'results', required: false, includeIfNull: false)
  final List<BulkListingItem>? results;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BulkListingResponse &&
          other.failedCount == failedCount &&
          other.okCount == okCount &&
          other.results == results;

  @override
  int get hashCode =>
      failedCount.hashCode + okCount.hashCode + results.hashCode;

  factory BulkListingResponse.fromJson(Map<String, dynamic> json) =>
      _$BulkListingResponseFromJson(json);

  Map<String, dynamic> toJson() => _$BulkListingResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
