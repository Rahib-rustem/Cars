//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dealer_make_count.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DealerMakeCount {
  /// Returns a new [DealerMakeCount] instance.
  DealerMakeCount({this.count, this.make});

  @JsonKey(name: r'count', required: false, includeIfNull: false)
  final int? count;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DealerMakeCount && other.count == count && other.make == make;

  @override
  int get hashCode => count.hashCode + make.hashCode;

  factory DealerMakeCount.fromJson(Map<String, dynamic> json) =>
      _$DealerMakeCountFromJson(json);

  Map<String, dynamic> toJson() => _$DealerMakeCountToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
