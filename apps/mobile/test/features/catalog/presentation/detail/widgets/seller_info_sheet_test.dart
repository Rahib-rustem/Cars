import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_info_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpSheet(
    WidgetTester tester, {
    String sellerName = 'Rahib Rustemzade',
    String? location,
    DateTime? memberSince,
    int? activeListingCount,
    required VoidCallback onCall,
    required VoidCallback onWhatsApp,
  }) async {
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Builder(
          builder: (context) => Scaffold(
            body: ElevatedButton(
              onPressed: () => showSellerInfoSheet(
                context,
                sellerName: sellerName,
                location: location,
                memberSince: memberSince,
                activeListingCount: activeListingCount,
                onCall: onCall,
                onWhatsApp: onWhatsApp,
              ),
              child: const Text('open'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
  }

  testWidgets('shows the name, location, and both stats when all are set', (
    tester,
  ) async {
    await pumpSheet(
      tester,
      location: 'Bakı',
      memberSince: DateTime(2021, 3, 1),
      activeListingCount: 5,
      onCall: () {},
      onWhatsApp: () {},
    );

    expect(find.text('Rahib Rustemzade'), findsOneWidget);
    expect(find.text('Bakı'), findsOneWidget);
    expect(find.text('SAYTDA'), findsOneWidget);
    expect(find.textContaining('2021'), findsOneWidget);
    expect(find.text('AKTİV ELANLAR'), findsOneWidget);
    expect(find.textContaining('5'), findsWidgets);
  });

  testWidgets('omits the stats row entirely when neither stat is set', (
    tester,
  ) async {
    await pumpSheet(tester, onCall: () {}, onWhatsApp: () {});

    expect(find.text('SAYTDA'), findsNothing);
  });

  testWidgets(
    'has no "send a message from the app" option — Mesaj is already a '
    'direct button on the contact bar itself',
    (tester) async {
      await pumpSheet(tester, onCall: () {}, onWhatsApp: () {});

      expect(find.text('Tətbiqdən mesaj göndər'), findsNothing);
    },
  );

  testWidgets('tapping Zəng et closes the sheet and invokes onCall', (
    tester,
  ) async {
    var called = false;
    await pumpSheet(tester, onCall: () => called = true, onWhatsApp: () {});

    await tester.tap(find.widgetWithText(FilledButton, 'Zəng et'));
    await tester.pumpAndSettle();

    expect(called, isTrue);
    expect(find.text('Zəng et'), findsNothing);
  });

  testWidgets(
    'tapping WhatsApp-da yazın closes the sheet and invokes onWhatsApp',
    (tester) async {
      var called = false;
      await pumpSheet(tester, onCall: () {}, onWhatsApp: () => called = true);

      await tester.tap(find.text('WhatsApp-da yazın'));
      await tester.pumpAndSettle();

      expect(called, isTrue);
    },
  );
}
