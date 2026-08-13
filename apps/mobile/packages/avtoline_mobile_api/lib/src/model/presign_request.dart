//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'presign_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PresignRequest {
  /// Returns a new [PresignRequest] instance.
  PresignRequest({
    required this.filename,

    required this.contentType,

    required this.mediaType,

    required this.fileSize,

    this.uploadKey,
  });

  @JsonKey(name: r'filename', required: true, includeIfNull: false)
  final String filename;

  @JsonKey(name: r'contentType', required: true, includeIfNull: false)
  final String contentType;

  @JsonKey(name: r'mediaType', required: true, includeIfNull: false)
  final String mediaType;

  @JsonKey(name: r'fileSize', required: true, includeIfNull: false)
  final int fileSize;

  @JsonKey(name: r'uploadKey', required: false, includeIfNull: false)
  final String? uploadKey;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PresignRequest &&
          other.filename == filename &&
          other.contentType == contentType &&
          other.mediaType == mediaType &&
          other.fileSize == fileSize &&
          other.uploadKey == uploadKey;

  @override
  int get hashCode =>
      filename.hashCode +
      contentType.hashCode +
      mediaType.hashCode +
      fileSize.hashCode +
      uploadKey.hashCode;

  factory PresignRequest.fromJson(Map<String, dynamic> json) =>
      _$PresignRequestFromJson(json);

  Map<String, dynamic> toJson() => _$PresignRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
