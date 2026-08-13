final class TelemetrySanitizer {
  const TelemetrySanitizer();

  static const redacted = '[REDACTED]';
  static final _sensitiveKey = RegExp(
    r'(authorization|token|secret|password|passcode|otp|phone|email|device.?id|cookie)',
    caseSensitive: false,
  );
  static final _bearer = RegExp(
    r'Bearer\s+[A-Za-z0-9._~+/=-]+',
    caseSensitive: false,
  );
  static final _jwt = RegExp(
    r'\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b',
  );
  static final _email = RegExp(r'\b[^\s@]+@[^\s@]+\.[^\s@]+\b');
  static final _phone = RegExp(r'(?<!\d)\+?\d[\d\s()-]{7,}\d(?!\d)');

  Map<String, Object> attributes(Map<String, Object?> input) => {
    for (final entry in input.entries)
      entry.key: _sensitiveKey.hasMatch(entry.key)
          ? redacted
          : _sanitize(entry.value),
  };

  String message(Object value) => _sanitizeString(value.toString());

  Object _sanitize(Object? value) => switch (value) {
    null => 'null',
    String text => _sanitizeString(text),
    num number => number,
    bool flag => flag,
    Map<Object?, Object?> map => attributes({
      for (final item in map.entries) '${item.key}': item.value,
    }).toString(),
    Iterable<Object?> items => items.map(_sanitize).toList().toString(),
    _ => _sanitizeString(value.toString()),
  };

  String _sanitizeString(String input) => input
      .replaceAll(_bearer, redacted)
      .replaceAll(_jwt, redacted)
      .replaceAll(_email, redacted)
      .replaceAll(_phone, redacted);
}
