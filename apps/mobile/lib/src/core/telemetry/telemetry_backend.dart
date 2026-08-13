abstract interface class TelemetryBackend {
  Future<void> setCollectionEnabled(bool enabled);
  Future<void> recordError(
    Object error,
    StackTrace stackTrace, {
    required bool fatal,
    required String reason,
  });
  Future<void> event(String name, Map<String, Object> attributes);
}

final class NoopTelemetryBackend implements TelemetryBackend {
  const NoopTelemetryBackend();
  @override
  Future<void> setCollectionEnabled(bool enabled) async {}
  @override
  Future<void> recordError(
    Object error,
    StackTrace stackTrace, {
    required bool fatal,
    required String reason,
  }) async {}
  @override
  Future<void> event(String name, Map<String, Object> attributes) async {}
}
