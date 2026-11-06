//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/day_stats.dart';
import 'package:avtoline_mobile_api/src/model/stats_totals.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'listing_daily_stats_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ListingDailyStatsResponse {
  /// Returns a new [ListingDailyStatsResponse] instance.
  ListingDailyStatsResponse({
    this.carId,

    this.carTitle,

    this.days,

    this.from,

    this.to,

    this.totals,
  });

  @JsonKey(name: r'carId', required: false, includeIfNull: false)
  final int? carId;

  @JsonKey(name: r'carTitle', required: false, includeIfNull: false)
  final String? carTitle;

  @JsonKey(name: r'days', required: false, includeIfNull: false)
  final List<DayStats>? days;

  @JsonKey(name: r'from', required: false, includeIfNull: false)
  final DateTime? from;

  @JsonKey(name: r'to', required: false, includeIfNull: false)
  final DateTime? to;

  @JsonKey(name: r'totals', required: false, includeIfNull: false)
  final StatsTotals? totals;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ListingDailyStatsResponse &&
          other.carId == carId &&
          other.carTitle == carTitle &&
          other.days == days &&
          other.from == from &&
          other.to == to &&
          other.totals == totals;

  @override
  int get hashCode =>
      carId.hashCode +
      carTitle.hashCode +
      days.hashCode +
      from.hashCode +
      to.hashCode +
      totals.hashCode;

  factory ListingDailyStatsResponse.fromJson(Map<String, dynamic> json) =>
      _$ListingDailyStatsResponseFromJson(json);

  Map<String, dynamic> toJson() => _$ListingDailyStatsResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
