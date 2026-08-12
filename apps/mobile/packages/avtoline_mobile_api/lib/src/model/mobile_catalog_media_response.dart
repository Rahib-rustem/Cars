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
    this.id,

    this.url,

    this.type,

    this.primary,

    this.displayOrder,

    this.width,

    this.height,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'url', required: false, includeIfNull: false)
  final String? url;

  @JsonKey(name: r'type', required: false, includeIfNull: false)
  final MobileCatalogMediaResponseTypeEnum? type;

  @JsonKey(name: r'primary', required: false, includeIfNull: false)
  final bool? primary;

  @JsonKey(name: r'displayOrder', required: false, includeIfNull: false)
  final int? displayOrder;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogMediaResponse &&
          other.id == id &&
          other.url == url &&
          other.type == type &&
          other.primary == primary &&
          other.displayOrder == displayOrder &&
          other.width == width &&
          other.height == height;

  @override
  int get hashCode =>
      id.hashCode +
      url.hashCode +
      type.hashCode +
      primary.hashCode +
      displayOrder.hashCode +
      width.hashCode +
      height.hashCode;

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
