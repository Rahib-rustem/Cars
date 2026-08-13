import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:firebase_performance/firebase_performance.dart';

import 'package:avtoline_mobile/src/core/telemetry/telemetry_backend.dart';

final class FirebaseTelemetryBackend implements TelemetryBackend {
  const FirebaseTelemetryBackend();

  @override
  Future<void> setCollectionEnabled(bool enabled) async {
    await Future.wait([
      FirebaseCrashlytics.instance.setCrashlyticsCollectionEnabled(enabled),
      FirebaseAnalytics.instance.setAnalyticsCollectionEnabled(enabled),
      FirebasePerformance.instance.setPerformanceCollectionEnabled(enabled),
    ]);
  }

  @override
  Future<void> recordError(
    Object error,
    StackTrace stackTrace, {
    required bool fatal,
    required String reason,
  }) => FirebaseCrashlytics.instance.recordError(
    error,
    stackTrace,
    fatal: fatal,
    reason: reason,
  );

  @override
  Future<void> event(String name, Map<String, Object> attributes) =>
      FirebaseAnalytics.instance.logEvent(name: name, parameters: attributes);
}
