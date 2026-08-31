import 'package:avtoline_mobile/src/core/money/usd_azn.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('converts USD at the official 1.70 peg', () {
    expect(usdToAzn(42700), 72590);
    expect(usdToAzn(49500), 84150);
  });

  test('converts EUR at the official 1.85 rate', () {
    expect(eurToAzn(30000), 55500);
  });

  test('treats USD and EUR as convertible foreign currencies', () {
    expect(isForeignCurrency('USD'), isTrue);
    expect(isForeignCurrency('usd'), isTrue);
    expect(isForeignCurrency('EUR'), isTrue);
    expect(isForeignCurrency('eur'), isTrue);
    expect(isForeignCurrency('AZN'), isFalse);
    expect(isForeignCurrency(null), isFalse);
  });
}
