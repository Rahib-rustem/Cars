//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_catalog_media_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileCatalogMediaResponse {
  /// Returns a new [MobileCatalogMediaResponse] instance.
  MobileCatalogMediaResponse({
    this.displayOrder,

    this.height,

    this.id,

    this.primary,

    this.type,

    this.url,

    this.width,
  });

  @JsonKey(name: r'displayOrder', required: false, includeIfNull: false)
  final int? displayOrder;

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'primary', required: false, includeIfNull: false)
  final bool? primary;

  @JsonKey(name: r'type', required: false, includeIfNull: false)
  final MobileCatalogMediaResponseTypeEnum? type;

  @JsonKey(name: r'url', required: false, includeIfNull: false)
  final String? url;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogMediaResponse &&
          other.displayOrder == displayOrder &&
          other.height == height &&
          other.id == id &&
          other.primary == primary &&
          other.type == type &&
          other.url == url &&
          other.width == width;

  @override
  int get hashCode =>
      displayOrder.hashCode +
      height.hashCode +
      id.hashCode +
      primary.hashCode +
      type.hashCode +
      url.hashCode +
      width.hashCode;

  factory MobileCatalogMediaResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileCatalogMediaResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileCatalogMediaResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MobileCatalogMediaResponseTypeEnum {
  @JsonValue(r'IMAGE')
  IMAGE(r'IMAGE'),
  @JsonValue(r'VIDEO')
  VIDEO(r'VIDEO');

  const MobileCatalogMediaResponseTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
