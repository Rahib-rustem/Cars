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
  ConfirmUploadRequest({
    this.draftId,

    required this.mediaType,

    required this.publicUrl,

    this.trimEndSeconds,

    this.trimStartSeconds,
  });

  @JsonKey(name: r'draftId', required: false, includeIfNull: false)
  final String? draftId;

  @JsonKey(name: r'mediaType', required: true, includeIfNull: false)
  final String mediaType;

  @JsonKey(name: r'publicUrl', required: true, includeIfNull: false)
  final String publicUrl;

  @JsonKey(name: r'trimEndSeconds', required: false, includeIfNull: false)
  final double? trimEndSeconds;

  @JsonKey(name: r'trimStartSeconds', required: false, includeIfNull: false)
  final double? trimStartSeconds;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ConfirmUploadRequest &&
          other.draftId == draftId &&
          other.mediaType == mediaType &&
          other.publicUrl == publicUrl &&
          other.trimEndSeconds == trimEndSeconds &&
          other.trimStartSeconds == trimStartSeconds;

  @override
  int get hashCode =>
      draftId.hashCode +
      mediaType.hashCode +
      publicUrl.hashCode +
      trimEndSeconds.hashCode +
      trimStartSeconds.hashCode;

  factory ConfirmUploadRequest.fromJson(Map<String, dynamic> json) =>
      _$ConfirmUploadRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ConfirmUploadRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
