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
    this.maintenance,

    this.maintenanceMessage,

    this.minimumSupportedVersion,

    this.platform,

    this.storeUrl,

    this.updateRequired,
  });

  @JsonKey(name: r'maintenance', required: false, includeIfNull: false)
  final bool? maintenance;

  @JsonKey(name: r'maintenanceMessage', required: false, includeIfNull: false)
  final String? maintenanceMessage;

  @JsonKey(
    name: r'minimumSupportedVersion',
    required: false,
    includeIfNull: false,
  )
  final String? minimumSupportedVersion;

  @JsonKey(name: r'platform', required: false, includeIfNull: false)
  final String? platform;

  @JsonKey(name: r'storeUrl', required: false, includeIfNull: false)
  final String? storeUrl;

  @JsonKey(name: r'updateRequired', required: false, includeIfNull: false)
  final bool? updateRequired;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileAppConfigResponse &&
          other.maintenance == maintenance &&
          other.maintenanceMessage == maintenanceMessage &&
          other.minimumSupportedVersion == minimumSupportedVersion &&
          other.platform == platform &&
          other.storeUrl == storeUrl &&
          other.updateRequired == updateRequired;

  @override
  int get hashCode =>
      maintenance.hashCode +
      maintenanceMessage.hashCode +
      minimumSupportedVersion.hashCode +
      platform.hashCode +
      storeUrl.hashCode +
      updateRequired.hashCode;

  factory MobileAppConfigResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileAppConfigResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileAppConfigResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
