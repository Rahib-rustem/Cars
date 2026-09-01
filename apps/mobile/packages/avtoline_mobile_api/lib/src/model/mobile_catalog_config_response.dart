//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_catalog_config_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileCatalogConfigResponse {
  /// Returns a new [MobileCatalogConfigResponse] instance.
  MobileCatalogConfigResponse({
    this.orderListingsEnabled,

    this.showroomProgramEnabled,
  });

  @JsonKey(name: r'orderListingsEnabled', required: false, includeIfNull: false)
  final bool? orderListingsEnabled;

  @JsonKey(
    name: r'showroomProgramEnabled',
    required: false,
    includeIfNull: false,
  )
  final bool? showroomProgramEnabled;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogConfigResponse &&
          other.orderListingsEnabled == orderListingsEnabled &&
          other.showroomProgramEnabled == showroomProgramEnabled;

  @override
  int get hashCode =>
      orderListingsEnabled.hashCode + showroomProgramEnabled.hashCode;

  factory MobileCatalogConfigResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileCatalogConfigResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileCatalogConfigResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
