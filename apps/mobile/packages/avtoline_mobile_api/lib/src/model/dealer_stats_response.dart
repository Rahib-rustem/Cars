//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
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

    this.inquiriesThisMonth,

    this.pendingListings,

    this.totalViews,
  });

  @JsonKey(name: r'activeListings', required: false, includeIfNull: false)
  final int? activeListings;

  @JsonKey(name: r'inquiriesThisMonth', required: false, includeIfNull: false)
  final int? inquiriesThisMonth;

  @JsonKey(name: r'pendingListings', required: false, includeIfNull: false)
  final int? pendingListings;

  @JsonKey(name: r'totalViews', required: false, includeIfNull: false)
  final int? totalViews;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DealerStatsResponse &&
          other.activeListings == activeListings &&
          other.inquiriesThisMonth == inquiriesThisMonth &&
          other.pendingListings == pendingListings &&
          other.totalViews == totalViews;

  @override
  int get hashCode =>
      activeListings.hashCode +
      inquiriesThisMonth.hashCode +
      pendingListings.hashCode +
      totalViews.hashCode;

  factory DealerStatsResponse.fromJson(Map<String, dynamic> json) =>
      _$DealerStatsResponseFromJson(json);

  Map<String, dynamic> toJson() => _$DealerStatsResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
