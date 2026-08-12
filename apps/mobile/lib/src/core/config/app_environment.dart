import 'package:flutter/foundation.dart';

enum AppFlavor { development, staging, production }

final class AppEnvironment {
  const AppEnvironment._({
    required this.flavor,
    required this.appName,
    required this.apiBaseUri,
    required this.publicSiteUri,
  });

  static AppEnvironment get development => AppEnvironment._(
    flavor: AppFlavor.development,
    appName: 'Avtoline Dev',
    apiBaseUri: Uri.parse(
      defaultTargetPlatform == TargetPlatform.android
          ? 'http://10.0.2.2:8080/api/mobile/v1'
          : 'http://127.0.0.1:8080/api/mobile/v1',
    ),
    publicSiteUri: Uri.parse('https://avtoline.az'),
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
