//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reply_template_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReplyTemplateResponse {
  /// Returns a new [ReplyTemplateResponse] instance.
  ReplyTemplateResponse({this.body, this.id, this.sortOrder, this.title});

  @JsonKey(name: r'body', required: false, includeIfNull: false)
  final String? body;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'sortOrder', required: false, includeIfNull: false)
  final int? sortOrder;

  @JsonKey(name: r'title', required: false, includeIfNull: false)
  final String? title;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReplyTemplateResponse &&
          other.body == body &&
          other.id == id &&
          other.sortOrder == sortOrder &&
          other.title == title;

  @override
  int get hashCode =>
      body.hashCode + id.hashCode + sortOrder.hashCode + title.hashCode;

  factory ReplyTemplateResponse.fromJson(Map<String, dynamic> json) =>
      _$ReplyTemplateResponseFromJson(json);

  Map<String, dynamic> toJson() => _$ReplyTemplateResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
