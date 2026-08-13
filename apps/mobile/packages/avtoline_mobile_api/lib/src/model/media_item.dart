//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'media_item.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MediaItem {
  /// Returns a new [MediaItem] instance.
  MediaItem({
    this.id,

    this.url,

    this.mediaType,

    this.displayOrder,

    this.width,

    this.height,

    this.primary,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'url', required: false, includeIfNull: false)
  final String? url;

  @JsonKey(name: r'mediaType', required: false, includeIfNull: false)
  final MediaItemMediaTypeEnum? mediaType;

  @JsonKey(name: r'displayOrder', required: false, includeIfNull: false)
  final int? displayOrder;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @JsonKey(name: r'primary', required: false, includeIfNull: false)
  final bool? primary;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MediaItem &&
          other.id == id &&
          other.url == url &&
          other.mediaType == mediaType &&
          other.displayOrder == displayOrder &&
          other.width == width &&
          other.height == height &&
          other.primary == primary;

  @override
  int get hashCode =>
      id.hashCode +
      url.hashCode +
      mediaType.hashCode +
      displayOrder.hashCode +
      width.hashCode +
      height.hashCode +
      primary.hashCode;

  factory MediaItem.fromJson(Map<String, dynamic> json) =>
      _$MediaItemFromJson(json);

  Map<String, dynamic> toJson() => _$MediaItemToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MediaItemMediaTypeEnum {
  @JsonValue(r'IMAGE')
  IMAGE(r'IMAGE'),
  @JsonValue(r'VIDEO')
  VIDEO(r'VIDEO');

  const MediaItemMediaTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
