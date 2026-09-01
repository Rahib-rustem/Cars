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

  testWidgets('shows foreign and AZN on one line', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '44.700',
        foreignCurrency: 'USD',
        primaryLabel: '≈ 75.990 ₼',
        isApprox: true,
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('≈ 75.990 ₼'), findsOneWidget);
    expect(find.text('44.700'), findsOneWidget);
    expect(find.text(r'$'), findsOneWidget);
    expect(find.byType(Column), findsNothing);
  });

  testWidgets('currency glyph exposes ISO code in tooltip', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '42.700',
        foreignCurrency: 'USD',
        primaryLabel: '≈ 72.590 ₼',
        isApprox: true,
      ),
    );

    expect(find.byTooltip('USD'), findsOneWidget);
  });

  testWidgets('foreign sits immediately left of AZN on the same baseline', (
    tester,
  ) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '44.700',
        foreignCurrency: 'USD',
        primaryLabel: '≈ 75.990 ₼',
        isApprox: true,
      ),
      width: 320,
    );

    final foreignBox = tester.getRect(find.text('44.700'));
    final aznBox = tester.getRect(find.text('≈ 75.990 ₼'));

    expect(foreignBox.left, lessThan(aznBox.left));
    expect(aznBox.top, closeTo(foreignBox.top, 4));
  });

  testWidgets('narrow card scales down without ellipsis', (tester) async {
    await pumpRow(
      tester,
      const ListingCardPriceRowData(
        foreignAmount: '9.999.999',
        foreignCurrency: 'USD',
        primaryLabel: '≈ 16.999.998 ₼',
        isApprox: true,
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('9.999.999'), findsOneWidget);
    expect(find.text('≈ 16.999.998 ₼'), findsOneWidget);
    expect(find.byType(FittedBox), findsOneWidget);
  });
}
