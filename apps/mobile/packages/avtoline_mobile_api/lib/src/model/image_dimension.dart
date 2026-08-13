//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'image_dimension.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ImageDimension {
  /// Returns a new [ImageDimension] instance.
  ImageDimension({this.url, this.width, this.height});

  @JsonKey(name: r'url', required: false, includeIfNull: false)
  final String? url;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImageDimension &&
          other.url == url &&
          other.width == width &&
          other.height == height;

  @override
  int get hashCode => url.hashCode + width.hashCode + height.hashCode;

  factory ImageDimension.fromJson(Map<String, dynamic> json) =>
      _$ImageDimensionFromJson(json);

  Map<String, dynamic> toJson() => _$ImageDimensionToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
