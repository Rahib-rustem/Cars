import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

abstract interface class WhatsAppLauncher {
  Future<bool> open({required String phone, required String message});
}

final class UrlLauncherWhatsAppLauncher implements WhatsAppLauncher {
  const UrlLauncherWhatsAppLauncher();

  @override
  Future<bool> open({required String phone, required String message}) {
    final digits = phone.replaceAll(RegExp(r'\D'), '');
    if (digits.isEmpty) return Future.value(false);
    final uri = Uri.https('wa.me', '/$digits', {'text': message});
    return launchUrl(uri, mode: LaunchMode.externalApplication);
  }
}

final whatsappLauncherProvider = Provider<WhatsAppLauncher>(
  (ref) => const UrlLauncherWhatsAppLauncher(),
);
