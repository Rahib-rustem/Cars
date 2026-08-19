import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/core/settings/app_settings_controller.dart';
import 'package:avtoline_mobile/src/core/settings/app_settings_store.dart';

final appSettingsStoreProvider = Provider<AppSettingsStore>(
  (ref) => SecureAppSettingsStore(ref.watch(secureStorageProvider)),
);

final appSettingsControllerProvider =
    ChangeNotifierProvider<AppSettingsController>(
      (ref) => AppSettingsController(ref.watch(appSettingsStoreProvider)),
    );
