import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/order_price_breakdown_block.dart';

/// Same content as web's OrderPriceBreakdownBlock (2026-11-04, as on the source).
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

  const byOrder = CatalogDetail(
    id: 1,
    make: 'Changan',
    model: 'Deepal S07',
    media: [],
    price: 27000,
    currency: 'USD',
    availableByOrder: true,
    customsDutyEstimate: 11000,
  );

  String textOf(WidgetTester tester, String key) => tester
      .widgetList<Text>(
        find.descendant(of: find.byKey(Key(key)), matching: find.byType(Text)),
      )
      .map((t) => t.data)
      .join(' | ');

  testWidgets('Bakı təhvili on one line and the computed customs', (tester) async {
    await pump(tester, byOrder);
    expect(find.text('Qiymət nədən ibarətdir'), findsOneWidget);
    expect(textOf(tester, 'orderPriceDelivery'), 'Bakı təhvili | 27 000 \$ ≈ 45 900 ₼');
    expect(textOf(tester, 'orderPriceCustoms'), 'Gömrük xərcləri | ≈ 11 000 ₼');
    expect(find.byKey(const Key('orderPriceTotal')), findsNothing);
    expect(find.byKey(const Key('orderPriceNote')), findsNothing);
  });

  testWidgets('customs still being calculated: says so', (tester) async {
    await pump(
      tester,
      const CatalogDetail(
        id: 1,
        make: 'Changan',
        model: 'X',
        media: [],
        price: 27000,
        currency: 'USD',
        availableByOrder: true,
      ),
    );
    expect(find.byKey(const Key('orderPriceCustomsPending')), findsOneWidget);
    expect(find.byKey(const Key('orderPriceCustoms')), findsNothing);
  });

  testWidgets('in-stock: nothing', (tester) async {
    await pump(
      tester,
      const CatalogDetail(id: 1, make: 'X', model: 'Y', media: [], price: 1000),
    );
    expect(find.byKey(const Key('orderPriceBreakdown')), findsNothing);
  });
}
