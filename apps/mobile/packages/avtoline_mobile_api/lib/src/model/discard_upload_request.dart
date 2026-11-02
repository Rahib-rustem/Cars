//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'discard_upload_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DiscardUploadRequest {
  /// Returns a new [DiscardUploadRequest] instance.
  DiscardUploadRequest({this.draftId, required this.publicUrl});

  @JsonKey(name: r'draftId', required: false, includeIfNull: false)
  final String? draftId;

  @JsonKey(name: r'publicUrl', required: true, includeIfNull: false)
  final String publicUrl;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DiscardUploadRequest &&
          other.draftId == draftId &&
          other.publicUrl == publicUrl;

  @override
  int get hashCode => draftId.hashCode + publicUrl.hashCode;

  factory DiscardUploadRequest.fromJson(Map<String, dynamic> json) =>
      _$DiscardUploadRequestFromJson(json);

  Map<String, dynamic> toJson() => _$DiscardUploadRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
