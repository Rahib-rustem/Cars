import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/order_price_breakdown_block.dart';

/// Same content as web's OrderPriceBreakdownBlock (2026-11-04: no total row, no note).
void main() {
  Future<void> pump(WidgetTester tester, CatalogDetail detail) =>
      tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(body: OrderPriceBreakdownBlock(detail: detail)),
        ),
      );

  const included = CatalogDetail(
    id: 1,
    make: 'Changan',
    model: 'Oshan X5 Plus',
    media: [],
    price: 28200,
    currency: 'AZN',
    availableByOrder: true,
    customsIncluded: true,
    bakuDeliveryPrice: 12800,
    bakuDeliveryCurrency: 'USD',
    customsDutyEstimate: 5902,
  );

  String textOf(WidgetTester tester, String key) => tester
      .widgetList<Text>(
        find.descendant(of: find.byKey(Key(key)), matching: find.byType(Text)),
      )
      .map((t) => t.data)
      .join(' | ');

  testWidgets('customs included: delivered price, customs = total − delivered, no note', (
    tester,
  ) async {
    await pump(tester, included);
    expect(find.text('Qiymət nədən ibarətdir'), findsOneWidget);
    expect(textOf(tester, 'orderPriceDelivery'), 'Bakı təhvili | 12 800 \$\n≈ 21 760 ₼');
    expect(textOf(tester, 'orderPriceCustoms'), 'Gömrük xərcləri | ≈ 6 440 ₼');
    expect(find.byKey(const Key('orderPriceTotal')), findsNothing);
    expect(find.byKey(const Key('orderPriceNote')), findsNothing);
  });

  testWidgets('customs included without a delivered price: nothing', (tester) async {
    await pump(
      tester,
      const CatalogDetail(
        id: 1,
        make: 'Changan',
        model: 'X',
        media: [],
        price: 28200,
        currency: 'AZN',
        availableByOrder: true,
        customsIncluded: true,
      ),
    );
    expect(find.byKey(const Key('orderPriceBreakdown')), findsNothing);
    expect(find.byKey(const Key('orderPriceNote')), findsNothing);
  });

  testWidgets('customs NOT included: delivered price and the estimate — the total is the headline', (tester) async {
    await pump(
      tester,
      const CatalogDetail(
        id: 1,
        make: 'Changan',
        model: 'X',
        media: [],
        price: 12800,
        currency: 'USD',
        availableByOrder: true,
        customsIncluded: false,
        customsDutyEstimate: 5902,
      ),
    );
    expect(textOf(tester, 'orderPriceCustoms'), 'Gömrük xərcləri (təxmini) | ≈ 5 902 ₼');
    expect(textOf(tester, 'orderPriceDelivery'), 'Bakı təhvili | 12 800 \$\n≈ 21 760 ₼');
    expect(find.byKey(const Key('orderPriceTotal')), findsNothing);
    expect(find.byKey(const Key('orderPriceNote')), findsNothing);
  });

  testWidgets('customs NOT included while pending: says so, no total', (tester) async {
    await pump(
      tester,
      const CatalogDetail(
        id: 1,
        make: 'Changan',
        model: 'X',
        media: [],
        price: 12800,
        currency: 'USD',
        availableByOrder: true,
        customsIncluded: false,
      ),
    );
    expect(find.byKey(const Key('orderPriceCustomsPending')), findsOneWidget);
    expect(find.byKey(const Key('orderPriceTotal')), findsNothing);
  });

  testWidgets('in-stock: nothing', (tester) async {
    await pump(
      tester,
      const CatalogDetail(id: 1, make: 'X', model: 'Y', media: [], price: 1000),
    );
    expect(find.byKey(const Key('orderPriceBreakdown')), findsNothing);
    expect(find.byKey(const Key('orderPriceNote')), findsNothing);
  });
}
