enum AppFlavor { development, staging, production }

final class AppEnvironment {
  const AppEnvironment._({
    required this.flavor,
    required this.appName,
    required this.apiBaseUri,
  });

  static final development = AppEnvironment._(
    flavor: AppFlavor.development,
    appName: 'Avtoline Dev',
    apiBaseUri: Uri.parse('http://10.0.2.2:8080/api/mobile/v1'),
  );

  static final staging = AppEnvironment._(
    flavor: AppFlavor.staging,
    appName: 'Avtoline Staging',
    apiBaseUri: Uri.parse('https://staging.avtoline.az/api/mobile/v1'),
  );

  static final production = AppEnvironment._(
    flavor: AppFlavor.production,
    appName: 'Avtoline',
    apiBaseUri: Uri.parse('https://avtoline.az/api/mobile/v1'),
  );

  final AppFlavor flavor;
  final String appName;
  final Uri apiBaseUri;

  bool get isProduction => flavor == AppFlavor.production;
}
