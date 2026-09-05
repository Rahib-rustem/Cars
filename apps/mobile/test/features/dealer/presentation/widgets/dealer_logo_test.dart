import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_logo.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pump(WidgetTester tester, Widget child) => tester.pumpWidget(
    MaterialApp(
      home: Scaffold(body: Center(child: child)),
    ),
  );

  testWidgets(
    'shows the car-glyph fallback, not a blank box, when there is no logo',
    (tester) async {
      await pump(tester, const DealerLogo(name: 'Nərgiz Motors'));

      expect(find.byIcon(Icons.directions_car_rounded), findsOneWidget);
    },
  );

  testWidgets(
    'renders the network image instead of the fallback when a URL is set',
    (tester) async {
      await pump(
        tester,
        const DealerLogo(
          name: 'Nərgiz Motors',
          url: 'https://cdn.example/logo.png',
        ),
      );

      expect(find.byIcon(Icons.directions_car_rounded), findsNothing);
    },
  );

  testWidgets('falls back for a blank (whitespace-only) URL, same as no URL', (
    tester,
  ) async {
    await pump(tester, const DealerLogo(name: 'Nərgiz Motors', url: '   '));

    expect(find.byIcon(Icons.directions_car_rounded), findsOneWidget);
  });

  testWidgets(
    'badge:true wraps the logo in a shadowed white ring, badge:false does not',
    (tester) async {
      await pump(tester, const DealerLogo(name: 'Nərgiz Motors', size: 52));
      final plain = tester.widgetList<Container>(find.byType(Container));
      expect(
        plain.any(
          (c) =>
              c.decoration is BoxDecoration &&
              (c.decoration! as BoxDecoration).boxShadow != null,
        ),
        isFalse,
      );

      await pump(
        tester,
        const DealerLogo(name: 'Nərgiz Motors', size: 52, badge: true),
      );
      final badged = tester.widgetList<Container>(find.byType(Container));
      expect(
        badged.any(
          (c) =>
              c.decoration is BoxDecoration &&
              (c.decoration! as BoxDecoration).boxShadow != null,
        ),
        isTrue,
      );
    },
  );

  testWidgets('badge:true keeps the same overall footprint as badge:false', (
    tester,
  ) async {
    await pump(
      tester,
      const DealerLogo(name: 'Nərgiz Motors', size: 52, badge: true),
    );

    final size = tester.getSize(find.byType(DealerLogo));
    expect(size, const Size(52, 52));
  });

  test('dealerTone is stable for the same name and can differ for another', () {
    final first = dealerTone('Avtoline Motors');
    final again = dealerTone('Avtoline Motors');
    final other = dealerTone('Zeynalov Auto');

    expect(first, equals(again));
    // Not a strict requirement (hashes can collide), but with 6 tones and
    // these two names it should — guards against dealerTone degenerating
    // into a constant.
    expect(first != other, isTrue);
  });
}
