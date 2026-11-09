//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'bulk_price_change.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BulkPriceChange {
  /// Returns a new [BulkPriceChange] instance.
  BulkPriceChange({required this.mode, required this.value});

  @JsonKey(name: r'mode', required: true, includeIfNull: false)
  final BulkPriceChangeModeEnum mode;

  @JsonKey(name: r'value', required: true, includeIfNull: false)
  final num value;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BulkPriceChange && other.mode == mode && other.value == value;

  @override
  int get hashCode => mode.hashCode + value.hashCode;

  factory BulkPriceChange.fromJson(Map<String, dynamic> json) =>
      _$BulkPriceChangeFromJson(json);

  Map<String, dynamic> toJson() => _$BulkPriceChangeToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum BulkPriceChangeModeEnum {
  @JsonValue(r'PERCENT')
  PERCENT(r'PERCENT'),
  @JsonValue(r'AMOUNT')
  AMOUNT(r'AMOUNT');

  const BulkPriceChangeModeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
