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
    this.displayOrder,

    this.height,

    this.id,

    this.mediaType,

    this.primary,

    this.url,

    this.width,
  });

  @JsonKey(name: r'displayOrder', required: false, includeIfNull: false)
  final int? displayOrder;

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'mediaType', required: false, includeIfNull: false)
  final MediaItemMediaTypeEnum? mediaType;

  @JsonKey(name: r'primary', required: false, includeIfNull: false)
  final bool? primary;

  @JsonKey(name: r'url', required: false, includeIfNull: false)
  final String? url;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MediaItem &&
          other.displayOrder == displayOrder &&
          other.height == height &&
          other.id == id &&
          other.mediaType == mediaType &&
          other.primary == primary &&
          other.url == url &&
          other.width == width;

  @override
  int get hashCode =>
      displayOrder.hashCode +
      height.hashCode +
      id.hashCode +
      mediaType.hashCode +
      primary.hashCode +
      url.hashCode +
      width.hashCode;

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
