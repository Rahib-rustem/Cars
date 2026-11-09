//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/stats_totals.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dealer_stats_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DealerStatsResponse {
  /// Returns a new [DealerStatsResponse] instance.
  DealerStatsResponse({
    this.activeListings,

    this.current,

    this.inquiriesThisMonth,

    this.pendingListings,

    this.period,

    this.previous,

    this.totalViews,
  });

  @JsonKey(name: r'activeListings', required: false, includeIfNull: false)
  final int? activeListings;

  @JsonKey(name: r'current', required: false, includeIfNull: false)
  final StatsTotals? current;

  @JsonKey(name: r'inquiriesThisMonth', required: false, includeIfNull: false)
  final int? inquiriesThisMonth;

  @JsonKey(name: r'pendingListings', required: false, includeIfNull: false)
  final int? pendingListings;

  @JsonKey(name: r'period', required: false, includeIfNull: false)
  final String? period;

  @JsonKey(name: r'previous', required: false, includeIfNull: false)
  final StatsTotals? previous;

  @JsonKey(name: r'totalViews', required: false, includeIfNull: false)
  final int? totalViews;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DealerStatsResponse &&
          other.activeListings == activeListings &&
          other.current == current &&
          other.inquiriesThisMonth == inquiriesThisMonth &&
          other.pendingListings == pendingListings &&
          other.period == period &&
          other.previous == previous &&
          other.totalViews == totalViews;

  @override
  int get hashCode =>
      activeListings.hashCode +
      current.hashCode +
      inquiriesThisMonth.hashCode +
      pendingListings.hashCode +
      period.hashCode +
      previous.hashCode +
      totalViews.hashCode;

  factory DealerStatsResponse.fromJson(Map<String, dynamic> json) =>
      _$DealerStatsResponseFromJson(json);

  Map<String, dynamic> toJson() => _$DealerStatsResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
