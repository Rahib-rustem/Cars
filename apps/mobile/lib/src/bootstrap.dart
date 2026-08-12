import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';

void bootstrap(AppEnvironment environment) {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    ProviderScope(
      overrides: [appEnvironmentProvider.overrideWithValue(environment)],
      child: const AvtolineApp(),
    ),
  );
}
