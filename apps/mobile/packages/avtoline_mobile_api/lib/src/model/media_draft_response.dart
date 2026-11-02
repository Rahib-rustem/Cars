//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'media_draft_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MediaDraftResponse {
  /// Returns a new [MediaDraftResponse] instance.
  MediaDraftResponse({this.draftId});

  @JsonKey(name: r'draftId', required: false, includeIfNull: false)
  final String? draftId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MediaDraftResponse && other.draftId == draftId;

  @override
  int get hashCode => draftId.hashCode;

  factory MediaDraftResponse.fromJson(Map<String, dynamic> json) =>
      _$MediaDraftResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MediaDraftResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
