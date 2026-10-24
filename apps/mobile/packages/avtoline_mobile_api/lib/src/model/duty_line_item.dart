//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'duty_line_item.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DutyLineItem {
  /// Returns a new [DutyLineItem] instance.
  DutyLineItem({this.code, this.name, this.value});

  @JsonKey(name: r'code', required: false, includeIfNull: false)
  final String? code;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'value', required: false, includeIfNull: false)
  final num? value;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DutyLineItem &&
          other.code == code &&
          other.name == name &&
          other.value == value;

  @override
  int get hashCode => code.hashCode + name.hashCode + value.hashCode;

  factory DutyLineItem.fromJson(Map<String, dynamic> json) =>
      _$DutyLineItemFromJson(json);

  Map<String, dynamic> toJson() => _$DutyLineItemToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
