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
  ConfirmUploadRequest({required this.mediaType, required this.publicUrl});

  @JsonKey(name: r'mediaType', required: true, includeIfNull: false)
  final String mediaType;

  @JsonKey(name: r'publicUrl', required: true, includeIfNull: false)
  final String publicUrl;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ConfirmUploadRequest &&
          other.mediaType == mediaType &&
          other.publicUrl == publicUrl;

  @override
  int get hashCode => mediaType.hashCode + publicUrl.hashCode;

  factory ConfirmUploadRequest.fromJson(Map<String, dynamic> json) =>
      _$ConfirmUploadRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ConfirmUploadRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
