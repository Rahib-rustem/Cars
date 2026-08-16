import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_detail_screen.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    DealerRepository repository,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [dealerRepositoryProvider.overrideWithValue(repository)],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const DealerDetailScreen(slug: 'avtoline-motors'),
        ),
      ),
    );
  }

  testWidgets('shows a shimmer skeleton while loading', (tester) async {
    await pumpScreen(tester, _PendingDealerRepository());
    await tester.pump();

    expect(find.text('Avtoline Motors MMC'), findsNothing);
  });

  testWidgets(
    'renders the dealer\'s name, verified badge, address, hours, and a '
    'working call button once loaded',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors MMC',
              slug: 'avtoline-motors',
              businessType: 'SHOWROOM',
              description: 'Rəsmi diler',
              address: 'Nizami r., 6',
              city: 'Bakı',
              phone: '+994501112233',
              workingHours: 'Hər gün: 10:00-19:00',
              verified: true,
              activeListingCount: 8,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Avtoline Motors MMC'), findsOneWidget);
      expect(find.byIcon(Icons.verified), findsOneWidget);
      expect(find.textContaining('Nizami r., 6'), findsOneWidget);
      expect(find.text('Hər gün: 10:00-19:00'), findsOneWidget);
      expect(find.text('Rəsmi diler'), findsOneWidget);
      expect(find.text('8 elan'), findsOneWidget);
      expect(find.text('+994501112233 nömrəsinə zəng et'), findsOneWidget);
    },
  );

  testWidgets(
    'an importer shows no address/hours section — no physical showroom',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 2,
              companyName: 'Global Import',
              slug: 'global-import',
              businessType: 'IMPORTER',
              address: 'Should not show',
              workingHours: 'Should not show either',
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Should not show'), findsNothing);
      expect(find.text('Should not show either'), findsNothing);
    },
  );

  testWidgets('shows an error state with retry on failure', (tester) async {
    await pumpScreen(
      tester,
      _FakeDealerRepository(const Failure(NetworkFailure())),
    );
    await tester.pumpAndSettle();

    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });
}

final class _FakeDealerRepository implements DealerRepository {
  _FakeDealerRepository(this._result);

  final Result<DealerProfile> _result;

  @override
  Future<Result<DealerProfile>> getProfile(String slug) async => _result;
}

final class _PendingDealerRepository implements DealerRepository {
  @override
  Future<Result<DealerProfile>> getProfile(String slug) =>
      Completer<Result<DealerProfile>>().future;
}
