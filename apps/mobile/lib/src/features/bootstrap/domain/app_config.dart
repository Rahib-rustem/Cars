final class AppConfig {
  const AppConfig({
    required this.platform,
    required this.minimumSupportedVersion,
    required this.updateRequired,
    required this.maintenance,
    this.maintenanceMessage,
    this.storeUri,
  });

  final String platform;
  final String minimumSupportedVersion;
  final bool updateRequired;
  final bool maintenance;
  final String? maintenanceMessage;
  final Uri? storeUri;
}
