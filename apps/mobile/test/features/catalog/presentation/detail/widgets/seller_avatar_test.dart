import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_avatar.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpAvatar(
    WidgetTester tester,
    String name, {
    double size = 36,
  }) => tester.pumpWidget(
    MaterialApp(home: Scaffold(body: SellerAvatar(name: name, size: size))),
  );

  testWidgets('shows the first letter of the name, uppercased', (
    tester,
  ) async {
    await pumpAvatar(tester, 'rahib');

    expect(find.text('R'), findsOneWidget);
  });

  testWidgets('a blank name falls back to "?" instead of crashing on an '
      'empty string', (tester) async {
    await pumpAvatar(tester, '   ');

    expect(find.text('?'), findsOneWidget);
  });

  testWidgets('leading whitespace is trimmed before taking the initial', (
    tester,
  ) async {
    await pumpAvatar(tester, '  Elvin Məmmədov');

    expect(find.text('E'), findsOneWidget);
  });

  testWidgets('the circle radius follows the requested size', (
    tester,
  ) async {
    await pumpAvatar(tester, 'Aygün', size: 56);

    final avatar = tester.widget<CircleAvatar>(find.byType(CircleAvatar));
    expect(avatar.radius, 28);
  });
}
