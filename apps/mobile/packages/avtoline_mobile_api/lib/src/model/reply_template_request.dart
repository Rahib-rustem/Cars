//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reply_template_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReplyTemplateRequest {
  /// Returns a new [ReplyTemplateRequest] instance.
  ReplyTemplateRequest({
    required this.body,

    this.sortOrder,

    required this.title,
  });

  @JsonKey(name: r'body', required: true, includeIfNull: false)
  final String body;

  @JsonKey(name: r'sortOrder', required: false, includeIfNull: false)
  final int? sortOrder;

  @JsonKey(name: r'title', required: true, includeIfNull: false)
  final String title;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReplyTemplateRequest &&
          other.body == body &&
          other.sortOrder == sortOrder &&
          other.title == title;

  @override
  int get hashCode => body.hashCode + sortOrder.hashCode + title.hashCode;

  factory ReplyTemplateRequest.fromJson(Map<String, dynamic> json) =>
      _$ReplyTemplateRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ReplyTemplateRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
