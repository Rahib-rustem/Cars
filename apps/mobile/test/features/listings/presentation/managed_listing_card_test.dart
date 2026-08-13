import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/managed_listing_card.dart';

void main() {
  testWidgets('rejected listing card is responsive at 320px', (tester) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: const Scaffold(
          body: ManagedListingCard(
            listing: ManagedListing(
              id: 7,
              make: 'Mercedes-Benz',
              model: 'GLE 450 4MATIC',
              status: ManagedListingStatus.rejected,
              rejectionReason: 'Şəkillər kifayət qədər aydın deyil',
            ),
          ),
        ),
      ),
    );

    expect(find.text('İmtina edilib'), findsOneWidget);
    expect(find.textContaining('Şəkillər kifayət qədər'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('all lifecycle actions wrap safely at 320px', (tester) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: ManagedListingCard(
            listing: const ManagedListing(
              id: 7,
              make: 'Mercedes-Benz',
              model: 'GLE 450 4MATIC',
              status: ManagedListingStatus.active,
            ),
            onEdit: () {},
            onMarkSold: () {},
            onDelete: () {},
          ),
        ),
      ),
    );

    expect(find.text('Redaktə et'), findsOneWidget);
    expect(find.text('Satıldı kimi işarələ'), findsOneWidget);
    expect(find.text('Sil'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
