import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/order_listing_badge.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpBadge(
    WidgetTester tester,
    OrderListingBadgeStyle style,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: OrderListingBadge(
            style: style,
            infoTooltip: style == OrderListingBadgeStyle.priceChip
                ? 'Stokda yoxdur.'
                : null,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('card style shows violet text chip', (tester) async {
    await pumpBadge(tester, OrderListingBadgeStyle.card);
    expect(find.text('Sifarişlə'), findsOneWidget);
    expect(find.byIcon(Icons.access_time_rounded), findsNothing);
  });

  testWidgets('price chip style shows clock and info icons', (tester) async {
    await pumpBadge(tester, OrderListingBadgeStyle.priceChip);
    expect(find.text('Sifarişlə'), findsOneWidget);
    expect(find.byIcon(Icons.access_time_rounded), findsOneWidget);
    expect(find.byIcon(Icons.info_outline_rounded), findsOneWidget);
  });
}
