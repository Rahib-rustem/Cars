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
  PresignResponse({this.height, this.publicUrl, this.uploadUrl, this.width});

  @JsonKey(name: r'height', required: false, includeIfNull: false)
  final int? height;

  @JsonKey(name: r'publicUrl', required: false, includeIfNull: false)
  final String? publicUrl;

  @JsonKey(name: r'uploadUrl', required: false, includeIfNull: false)
  final String? uploadUrl;

  @JsonKey(name: r'width', required: false, includeIfNull: false)
  final int? width;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PresignResponse &&
          other.height == height &&
          other.publicUrl == publicUrl &&
          other.uploadUrl == uploadUrl &&
          other.width == width;

  @override
  int get hashCode =>
      height.hashCode +
      publicUrl.hashCode +
      uploadUrl.hashCode +
      width.hashCode;

  factory PresignResponse.fromJson(Map<String, dynamic> json) =>
      _$PresignResponseFromJson(json);

  Map<String, dynamic> toJson() => _$PresignResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
