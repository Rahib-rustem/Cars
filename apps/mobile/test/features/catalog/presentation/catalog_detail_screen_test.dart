import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/platform/content_sharer.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets(
    'shows the detail skeleton, not the catalog grid skeleton, while loading',
    (tester) async {
      final pending = Completer<Result<CatalogDetail>>();

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _PendingDetailRepository(pending.future),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 42),
          ),
        ),
      );
      await tester.pump();

      expect(find.byType(CatalogDetailSkeleton), findsOneWidget);
      expect(find.byType(CatalogSkeleton), findsNothing);

      pending.complete(
        const Success(
          CatalogDetail(id: 42, make: 'BMW', model: 'X5', media: []),
        ),
      );
      await tester.pumpAndSettle();
    },
  );

  testWidgets('renders detail at 320px without overflow', (tester) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    const detail = CatalogDetail(
      id: 42,
      make: 'Mercedes-Benz',
      model: 'GLE 450 4MATIC',
      media: [],
      year: 2025,
      price: 125000,
      currency: 'AZN',
      mileage: 12000,
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      description: 'Rəsmi servis tarixçəsi mövcuddur.',
      dealerName: 'Avtoline Motors',
      dealerVerified: true,
    );
    final phoneDialer = _FakePhoneDialer();
    final sharer = _FakeContentSharer();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogRepositoryProvider.overrideWithValue(
            _DetailRepository(detail),
          ),
          phoneDialerProvider.overrideWithValue(phoneDialer),
          contentSharerProvider.overrideWithValue(sharer),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const CatalogDetailScreen(listingId: 42),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Mercedes-Benz GLE 450 4MATIC'), findsOneWidget);
    expect(find.text('125.000 AZN'), findsOneWidget);
    expect(find.text('Xüsusiyyətlər'), findsOneWidget);

    await tester.ensureVisible(find.text('Telefonu göstər'));
    await tester.tap(find.text('Telefonu göstər'));
    await tester.pumpAndSettle();

    expect(find.text('+994501234567 nömrəsinə zəng et'), findsOneWidget);
    await tester.tap(find.text('+994501234567 nömrəsinə zəng et'));
    await tester.pump();
    expect(phoneDialer.calls, ['+994501234567']);

    await tester.tap(find.byTooltip('Elanı paylaş'));
    await tester.pump();
    expect(
      sharer.uri.toString(),
      'https://avtoline.az/elanlar/42-mercedes-benz-gle-450-4matic-2025',
    );
    expect(tester.takeException(), isNull);
  });
}

final class _FakeContentSharer implements ContentSharer {
  Uri? uri;

  @override
  Future<bool> share({required String title, required Uri uri}) async {
    this.uri = uri;
    return true;
  }
}

final class _FakePhoneDialer implements PhoneDialer {
  final List<String> calls = [];

  @override
  Future<bool> call(String phone) async {
    calls.add(phone);
    return true;
  }
}

final class _PendingDetailRepository implements CatalogRepository {
  const _PendingDetailRepository(this._pending);

  final Future<Result<CatalogDetail>> _pending;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) => _pending;

  @override
  Future<Result<String>> revealContactPhone(int id) async =>
      const Success('+994501234567');

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) {
    throw UnimplementedError();
  }
}

final class _DetailRepository implements CatalogRepository {
  const _DetailRepository(this.detail);

  final CatalogDetail detail;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) async => Success(detail);

  @override
  Future<Result<String>> revealContactPhone(int id) async =>
      const Success('+994501234567');

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) {
    throw UnimplementedError();
  }
}
