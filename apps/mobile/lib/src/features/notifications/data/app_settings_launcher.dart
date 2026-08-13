import 'package:permission_handler/permission_handler.dart' as ph;

abstract interface class AppSettingsLauncher {
  Future<bool> open();
}

final class PermissionHandlerAppSettingsLauncher
    implements AppSettingsLauncher {
  const PermissionHandlerAppSettingsLauncher();

  @override
  Future<bool> open() => ph.openAppSettings();
}
