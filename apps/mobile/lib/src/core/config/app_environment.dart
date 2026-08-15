import 'package:flutter/foundation.dart';

enum AppFlavor { development, staging, production }

final class AppEnvironment {
  const AppEnvironment._({
    required this.flavor,
    required this.appName,
    required this.apiBaseUri,
    required this.publicSiteUri,
  });

  /// The dev backend's loopback aliases (Android emulator's `10.0.2.2`,
  /// the iOS Simulator's `127.0.0.1`) only resolve back to the Mac when
  /// the app runs *on* the Mac's own virtualized devices. A physical
  /// phone is a separate machine on the network, so it needs the Mac's
  /// real LAN address instead — pass it at run time, e.g.
  /// `flutter run --flavor dev -t lib/main_dev.dart --dart-define=API_HOST=192.168.1.13`.
  static const _devApiHostOverride = String.fromEnvironment('API_HOST');

  static AppEnvironment get development => AppEnvironment._(
    flavor: AppFlavor.development,
    appName: 'Avtoline Dev',
    apiBaseUri: devApiBaseUri(
      hostOverride: _devApiHostOverride,
      platform: defaultTargetPlatform,
    ),
    publicSiteUri: Uri.parse('https://avtoline.az'),
  );

  @visibleForTesting
  static Uri devApiBaseUri({
    required String hostOverride,
    required TargetPlatform platform,
  }) => Uri.parse(
    hostOverride.isNotEmpty
        ? 'http://$hostOverride:8080/api/mobile/v1'
        : platform == TargetPlatform.android
        ? 'http://10.0.2.2:8080/api/mobile/v1'
        : 'http://127.0.0.1:8080/api/mobile/v1',
  );

  static final staging = AppEnvironment._(
    flavor: AppFlavor.staging,
    appName: 'Avtoline Staging',
    apiBaseUri: Uri.parse('https://staging.avtoline.az/api/mobile/v1'),
    publicSiteUri: Uri.parse('https://staging.avtoline.az'),
  );

  static final production = AppEnvironment._(
    flavor: AppFlavor.production,
    appName: 'Avtoline',
    apiBaseUri: Uri.parse('https://avtoline.az/api/mobile/v1'),
    publicSiteUri: Uri.parse('https://avtoline.az'),
  );

  final AppFlavor flavor;
  final String appName;
  final Uri apiBaseUri;
  final Uri publicSiteUri;

  bool get isProduction => flavor == AppFlavor.production;
}
