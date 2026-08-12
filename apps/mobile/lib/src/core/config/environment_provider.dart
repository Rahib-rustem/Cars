import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/config/app_environment.dart';

final appEnvironmentProvider = Provider<AppEnvironment>((ref) {
  throw StateError('AppEnvironment must be provided during bootstrap.');
});
