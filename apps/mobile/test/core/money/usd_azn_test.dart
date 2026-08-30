import 'package:avtoline_mobile/src/core/money/usd_azn.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('converts at the official 1.70 peg', () {
    expect(usdToAzn(42700), 72590);
    expect(usdToAzn(49500), 84150);
  });

  test('treats only USD as convertible', () {
    expect(isUsdCurrency('USD'), isTrue);
    expect(isUsdCurrency('usd'), isTrue);
    expect(isUsdCurrency('AZN'), isFalse);
    expect(isUsdCurrency(null), isFalse);
  });
}
