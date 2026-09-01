import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price_row_view.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const cardWidth = 171.0;

  Future<void> pumpRow(
    WidgetTester tester,
    ListingCardPriceRowData row, {
    double width = cardWidth,
  }) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SizedBox(
            key: const Key('price-row-host'),
            width: width,
            child: ListingCardPriceRowView(row: row),
          ),
        ),
      ),
    );
  }

  testWidgets('stacks AZN on top and foreign below', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '44.700',
        foreignCurrency: 'USD',
        primaryLabel: '75.990 ₼',
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('75.990 ₼'), findsOneWidget);
    expect(find.text('44.700'), findsOneWidget);
    expect(find.text(r'$'), findsOneWidget);
    expect(find.byType(Column), findsOneWidget);
  });

  testWidgets('currency glyph exposes ISO code in tooltip', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '42.700',
        foreignCurrency: 'USD',
        primaryLabel: '72.590 ₼',
      ),
    );

    expect(find.byTooltip('USD'), findsOneWidget);
  });

  testWidgets('AZN sits above foreign in stacked layout', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '44.700',
        foreignCurrency: 'USD',
        primaryLabel: '75.990 ₼',
      ),
      width: 320,
    );

    final aznBox = tester.getRect(find.text('75.990 ₼'));
    final foreignBox = tester.getRect(find.text('44.700'));

    expect(aznBox.top, lessThan(foreignBox.top));
    expect(foreignBox.top, greaterThanOrEqualTo(aznBox.bottom - 2));
  });

  testWidgets('narrow card scales down without ellipsis', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '9.999.999',
        foreignCurrency: 'USD',
        primaryLabel: '16.999.998 ₼',
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('9.999.999'), findsOneWidget);
    expect(find.text('16.999.998 ₼'), findsOneWidget);
    expect(find.byType(FittedBox), findsOneWidget);
  });

  testWidgets('shows ≈ on foreign line for by-order listings', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '95.000',
        foreignCurrency: 'USD',
        primaryLabel: '≈ 161.500 ₼',
        isApprox: true,
        foreignIsApprox: true,
      ),
    );

    expect(find.text('≈ 95.000'), findsOneWidget);
  });
}
