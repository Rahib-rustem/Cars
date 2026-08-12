//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'presign_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PresignResponse {
  /// Returns a new [PresignResponse] instance.
  PresignResponse({this.uploadUrl, this.publicUrl, this.width, this.height});

  @JsonKey(name: r'uploadUrl', required: false, includeIfNull: false)
  final String? uploadUrl;

  @JsonKey(name: r'publicUrl', required: false, includeIfNull: false)
  final String? publicUrl;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PresignResponse &&
          other.uploadUrl == uploadUrl &&
          other.publicUrl == publicUrl &&
          other.width == width &&
          other.height == height;

  @override
  int get hashCode =>
      uploadUrl.hashCode +
      publicUrl.hashCode +
      width.hashCode +
      height.hashCode;

  factory PresignResponse.fromJson(Map<String, dynamic> json) =>
      _$PresignResponseFromJson(json);

  Map<String, dynamic> toJson() => _$PresignResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
