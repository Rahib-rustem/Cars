//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_app_config_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileAppConfigResponse {
  /// Returns a new [MobileAppConfigResponse] instance.
  MobileAppConfigResponse({
    this.platform,

    this.minimumSupportedVersion,

    this.updateRequired,

    this.maintenance,

    this.maintenanceMessage,

    this.storeUrl,
  });

  @JsonKey(name: r'platform', required: false, includeIfNull: false)
  final String? platform;

  @JsonKey(
    name: r'minimumSupportedVersion',
    required: false,
    includeIfNull: false,
  )
  final String? minimumSupportedVersion;

  @JsonKey(name: r'updateRequired', required: false, includeIfNull: false)
  final bool? updateRequired;

  @JsonKey(name: r'maintenance', required: false, includeIfNull: false)
  final bool? maintenance;

  @JsonKey(name: r'maintenanceMessage', required: false, includeIfNull: false)
  final String? maintenanceMessage;

  @JsonKey(name: r'storeUrl', required: false, includeIfNull: false)
  final String? storeUrl;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileAppConfigResponse &&
          other.platform == platform &&
          other.minimumSupportedVersion == minimumSupportedVersion &&
          other.updateRequired == updateRequired &&
          other.maintenance == maintenance &&
          other.maintenanceMessage == maintenanceMessage &&
          other.storeUrl == storeUrl;

  @override
  int get hashCode =>
      platform.hashCode +
      minimumSupportedVersion.hashCode +
      updateRequired.hashCode +
      maintenance.hashCode +
      maintenanceMessage.hashCode +
      storeUrl.hashCode;

  factory MobileAppConfigResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileAppConfigResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileAppConfigResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
