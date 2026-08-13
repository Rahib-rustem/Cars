import 'package:url_launcher/url_launcher.dart';

abstract interface class AppStoreLauncher {
  Future<bool> open(Uri uri);
}

final class UrlAppStoreLauncher implements AppStoreLauncher {
  const UrlAppStoreLauncher();
  @override
  Future<bool> open(Uri uri) =>
      launchUrl(uri, mode: LaunchMode.externalApplication);
}
