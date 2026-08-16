import 'dart:io';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_providers.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pump(
    WidgetTester tester, {
    required BusinessApplicationRepository repository,
  }) async {
    tester.view.physicalSize = const Size(400, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final session = SessionController(_UnusedAuthRepository())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          businessApplicationRepositoryProvider.overrideWithValue(repository),
          catalogRepositoryProvider.overrideWithValue(const _FakeCatalog()),
          sessionControllerProvider.overrideWith((ref) => session),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const BusinessApplicationScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'an anonymous caller sees a sign-in prompt instead of the form — the '
    'application endpoint requires an authenticated session',
    (tester) async {
      tester.view.physicalSize = const Size(400, 2400);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            businessApplicationRepositoryProvider.overrideWithValue(
              _FakeRepository(),
            ),
            catalogRepositoryProvider.overrideWithValue(const _FakeCatalog()),
            // Never authenticated() — stays at the default `restoring`
            // status, which the screen's gate treats the same as
            // unauthenticated. Its AuthRepository is never touched: this
            // controller's restore() is only invoked elsewhere, not from
            // this screen.
            sessionControllerProvider.overrideWith(
              (ref) => SessionController(_UnusedAuthRepository()),
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const BusinessApplicationScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Daxil ol'), findsOneWidget);
      expect(find.text('Şirkət adı'), findsNothing);
    },
  );

  testWidgets(
    'shows the empty-state form when the caller has never applied, submit '
    'stays disabled until every required field and a document are present',
    (tester) async {
      await pump(tester, repository: _FakeRepository());

      expect(find.text('Şirkət adı'), findsOneWidget);
      final submitButton = tester.widget<FilledButton>(
        find.widgetWithText(FilledButton, 'Müraciəti göndər'),
      );
      expect(
        submitButton.onPressed,
        isNull,
        reason: 'no fields filled in yet',
      );
    },
  );

  testWidgets(
    'the make picker only appears for Importer, not Showroom',
    (tester) async {
      await pump(tester, repository: _FakeRepository());

      expect(find.text('İdxal etdiyiniz markalar'), findsNothing);

      await tester.tap(find.text('İdxalçı'));
      await tester.pumpAndSettle();

      expect(find.text('İdxal etdiyiniz markalar'), findsOneWidget);
      expect(find.text('BMW'), findsOneWidget);

      await tester.tap(find.text('Avtosalon'));
      await tester.pumpAndSettle();

      expect(find.text('İdxal etdiyiniz markalar'), findsNothing);
    },
  );

  testWidgets(
    'shows the status panel with the review note instead of the form when '
    'an application is already pending',
    (tester) async {
      await pump(
        tester,
        repository: _FakeRepository(
          existing: const BusinessApplication(
            companyName: 'Avtoline Motors',
            businessType: BusinessType.showroom,
            status: BusinessApplicationStatus.pending,
          ),
        ),
      );

      expect(find.text('Avtoline Motors'), findsOneWidget);
      expect(find.text('Nəzərdən keçirilir'), findsOneWidget);
      expect(find.text('Şirkət adı'), findsNothing);
    },
  );

  testWidgets(
    'a rejected application shows the reapply button, which switches back '
    'to the form',
    (tester) async {
      await pump(
        tester,
        repository: _FakeRepository(
          existing: const BusinessApplication(
            companyName: 'Avtoline Motors',
            businessType: BusinessType.showroom,
            status: BusinessApplicationStatus.rejected,
            reviewNote: 'Sənədlər natamamdır.',
          ),
        ),
      );

      expect(find.text('İmtina edilib'), findsOneWidget);
      expect(find.text('Sənədlər natamamdır.'), findsOneWidget);

      await tester.tap(find.text('Yenidən müraciyət et'));
      await tester.pumpAndSettle();

      expect(find.text('Şirkət adı'), findsOneWidget);
    },
  );

}

final class _FakeCatalog implements CatalogRepository {
  const _FakeCatalog();

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([
    VehicleOption(id: 'bmw', name: 'BMW'),
    VehicleOption(id: 'audi', name: 'Audi'),
  ]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<CatalogDetail>> getListing(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<String>> revealContactPhone(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) {
    throw UnimplementedError();
  }
}

final class _FakeRepository implements BusinessApplicationRepository {
  _FakeRepository({this.existing});

  final BusinessApplication? existing;

  @override
  Future<Result<BusinessApplication?>> getApplication() async =>
      Success(existing);

  @override
  Future<Result<BusinessApplication>> submit(
    BusinessApplicationDraft draft,
  ) async => Success(
    BusinessApplication(
      companyName: draft.companyName,
      businessType: draft.businessType,
      status: BusinessApplicationStatus.pending,
    ),
  );

  @override
  Future<Result<String>> uploadDocument(File file) async =>
      const Success('https://cdn/doc.pdf');
}

/// The session is already authenticated at construction, so none of these
/// ever get called — only present to satisfy SessionController's
/// constructor.
final class _UnusedAuthRepository implements AuthRepository {
  @override
  Future<Result<String?>> sendOtp(String phone) => throw UnimplementedError();

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) => throw UnimplementedError();

  @override
  Future<Result<AuthUser?>> restoreSession() => throw UnimplementedError();

  @override
  Future<Result<AuthUser>> validateSession() => throw UnimplementedError();

  @override
  Future<Result<void>> logout() => throw UnimplementedError();

  @override
  Future<Result<void>> logoutAll() => throw UnimplementedError();

  @override
  Future<void> clearLocalSession() async {}
}
