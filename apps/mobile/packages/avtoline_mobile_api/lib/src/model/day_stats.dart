//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'day_stats.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DayStats {
  /// Returns a new [DayStats] instance.
  DayStats({
    this.day,

    this.favorites,

    this.inquiries,

    this.phoneReveals,

    this.views,
  });

  @JsonKey(name: r'day', required: false, includeIfNull: false)
  final DateTime? day;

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
      other is DayStats &&
          other.day == day &&
          other.favorites == favorites &&
          other.inquiries == inquiries &&
          other.phoneReveals == phoneReveals &&
          other.views == views;

  @override
  int get hashCode =>
      day.hashCode +
      favorites.hashCode +
      inquiries.hashCode +
      phoneReveals.hashCode +
      views.hashCode;

  factory DayStats.fromJson(Map<String, dynamic> json) =>
      _$DayStatsFromJson(json);

  Map<String, dynamic> toJson() => _$DayStatsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
