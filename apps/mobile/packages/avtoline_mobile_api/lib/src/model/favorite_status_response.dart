//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'favorite_status_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FavoriteStatusResponse {
  /// Returns a new [FavoriteStatusResponse] instance.
  FavoriteStatusResponse({this.favorited});

  @JsonKey(name: r'favorited', required: false, includeIfNull: false)
  final bool? favorited;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FavoriteStatusResponse && other.favorited == favorited;

  @override
  int get hashCode => favorited.hashCode;

  factory FavoriteStatusResponse.fromJson(Map<String, dynamic> json) =>
      _$FavoriteStatusResponseFromJson(json);

  Map<String, dynamic> toJson() => _$FavoriteStatusResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
