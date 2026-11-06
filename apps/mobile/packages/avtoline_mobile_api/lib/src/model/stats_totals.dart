//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'stats_totals.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StatsTotals {
  /// Returns a new [StatsTotals] instance.
  StatsTotals({this.favorites, this.inquiries, this.phoneReveals, this.views});

  @JsonKey(name: r'favorites', required: false, includeIfNull: false)
  final int? favorites;

  @JsonKey(name: r'inquiries', required: false, includeIfNull: false)
  final int? inquiries;

  @JsonKey(name: r'phoneReveals', required: false, includeIfNull: false)
  final int? phoneReveals;

  @JsonKey(name: r'views', required: false, includeIfNull: false)
  final int? views;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StatsTotals &&
          other.favorites == favorites &&
          other.inquiries == inquiries &&
          other.phoneReveals == phoneReveals &&
          other.views == views;

  @override
  int get hashCode =>
      favorites.hashCode +
      inquiries.hashCode +
      phoneReveals.hashCode +
      views.hashCode;

  factory StatsTotals.fromJson(Map<String, dynamic> json) =>
      _$StatsTotalsFromJson(json);

  Map<String, dynamic> toJson() => _$StatsTotalsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
