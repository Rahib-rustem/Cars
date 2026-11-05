//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/bulk_price_change.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'bulk_listing_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BulkListingRequest {
  /// Returns a new [BulkListingRequest] instance.
  BulkListingRequest({required this.action, required this.ids, this.price});

  @JsonKey(name: r'action', required: true, includeIfNull: false)
  final BulkListingRequestActionEnum action;

  @JsonKey(name: r'ids', required: true, includeIfNull: false)
  final List<int> ids;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final BulkPriceChange? price;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BulkListingRequest &&
          other.action == action &&
          other.ids == ids &&
          other.price == price;

  @override
  int get hashCode => action.hashCode + ids.hashCode + price.hashCode;

  factory BulkListingRequest.fromJson(Map<String, dynamic> json) =>
      _$BulkListingRequestFromJson(json);

  Map<String, dynamic> toJson() => _$BulkListingRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum BulkListingRequestActionEnum {
  @JsonValue(r'MARK_SOLD')
  MARK_SOLD(r'MARK_SOLD'),
  @JsonValue(r'BUMP')
  BUMP(r'BUMP'),
  @JsonValue(r'CHANGE_PRICE')
  CHANGE_PRICE(r'CHANGE_PRICE'),
  @JsonValue(r'DELETE')
  DELETE(r'DELETE');

  const BulkListingRequestActionEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
