import 'package:avtoline_mobile/src/core/telemetry/telemetry_sanitizer.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const sanitizer = TelemetrySanitizer();

  test('redacts sensitive keys recursively', () {
    final output = sanitizer.attributes({
      'screen': 'catalog',
      'authorization': 'Bearer access-secret',
      'context': {'phone': '+994501234567', 'result': 'success'},
    });

    expect(output['screen'], 'catalog');
    expect(output['authorization'], TelemetrySanitizer.redacted);
    expect(output['context'], isNot(contains('+994501234567')));
    expect(output['context'], isNot(contains('access-secret')));
  });

  test('redacts bearer, jwt, email, and phone values in free text', () {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.signature_part';
    final output = sanitizer.message(
      'Bearer token-value $jwt owner@example.com +994 50 123 45 67',
    );

    expect(output, isNot(contains('token-value')));
    expect(output, isNot(contains('eyJ')));
    expect(output, isNot(contains('owner@example.com')));
    expect(output, isNot(contains('123 45 67')));
  });
}
