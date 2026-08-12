//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'confirm_upload_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ConfirmUploadRequest {
  /// Returns a new [ConfirmUploadRequest] instance.
  ConfirmUploadRequest({required this.publicUrl, required this.mediaType});

  @JsonKey(name: r'publicUrl', required: true, includeIfNull: false)
  final String publicUrl;

  @JsonKey(name: r'mediaType', required: true, includeIfNull: false)
  final String mediaType;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ConfirmUploadRequest &&
          other.publicUrl == publicUrl &&
          other.mediaType == mediaType;

  @override
  int get hashCode => publicUrl.hashCode + mediaType.hashCode;

  factory ConfirmUploadRequest.fromJson(Map<String, dynamic> json) =>
      _$ConfirmUploadRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ConfirmUploadRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
