import 'dart:async';
import 'dart:io';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/app/widgets/chip_list_field.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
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

import '../../catalog/test_support/catalog_repository_vehicle_search_stubs.dart';

void main() {
  Future<void> pump(
    WidgetTester tester, {
    required BusinessApplicationRepository repository,
    CatalogRepository catalog = const _FakeCatalog(),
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
          catalogRepositoryProvider.overrideWithValue(catalog),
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

  Future<void> pumpGuest(
    WidgetTester tester, {
    required BusinessApplicationRepository repository,
    AuthRepository auth = const _FakeAuth(),
  }) async {
    tester.view.physicalSize = const Size(400, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          businessApplicationRepositoryProvider.overrideWithValue(repository),
          catalogRepositoryProvider.overrideWithValue(const _FakeCatalog()),
          authRepositoryProvider.overrideWithValue(auth),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          // Never authenticated() — a guest opening the form straight from
          // the Salonlar banner.
          sessionControllerProvider.overrideWith(
            (ref) => SessionController(auth),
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
  }

  testWidgets(
    'a guest opens the form directly — no sign-in wall, no explanatory '
    'mobile-OTP hint cluttering the top of the form (2026-09-05, '
    'istifadəçi: "bu text sil, lazım deyil")',
    (tester) async {
      await pumpGuest(tester, repository: _FakeRepository());

      expect(find.text('Şirkət adı'), findsOneWidget);
      expect(find.text('Müraciət edən şəxsin adı'), findsOneWidget);
      // Grouped sections, still — just without the hint line under them.
      expect(find.text('Müraciət edən şəxs'), findsOneWidget);
      expect(find.text('Avtosalon məlumatları'), findsOneWidget);
      expect(
        find.textContaining('SMS kodu ilə təsdiqləyəcəksiniz'),
        findsNothing,
      );
      expect(find.text('Daxil ol'), findsNothing);
    },
  );

  testWidgets(
    'a guest fills the form, confirms a number via inline OTP at submit, and '
    'the application is posted on the fresh session',
    (tester) async {
      final repo = _FakeRepository();
      await pumpGuest(tester, repository: repo);

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Müraciət edən şəxsin adı'),
        'Rəşad Məmmədov',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Şirkət adı'),
        'Test Salon MMC',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'WhatsApp nömrəsi'),
        '+994505556677',
      );
      await tester.pumpAndSettle();

      await tester.tap(find.widgetWithText(FilledButton, 'Müraciəti göndər'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      // The OTP sheet, not a posted application.
      expect(repo.lastDraft, isNull);
      expect(find.text('Mobil nömrənizi daxil edin'), findsOneWidget);

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Mobil nömrə'),
        '+994505556677',
      );
      await tester.tap(find.text('Kodu göndər'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await tester.enterText(
        find.widgetWithText(TextFormField, '6 rəqəmli kod'),
        '123456',
      );
      await tester.tap(find.text('Təsdiqlə'));
      await tester.pumpAndSettle();

      expect(repo.lastDraft, isNotNull);
      expect(repo.lastDraft!.companyName, 'Test Salon MMC');
      expect(repo.lastDraft!.applicantName, 'Rəşad Məmmədov');
    },
  );

  testWidgets('shows a content-shaped skeleton, not a bare spinner, while the '
      'existing application is loading', (tester) async {
    tester.view.physicalSize = const Size(400, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final session = SessionController(_UnusedAuthRepository())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    final pending = Completer<Result<BusinessApplication?>>();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          businessApplicationRepositoryProvider.overrideWithValue(
            _StallingRepository(pending),
          ),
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
    await tester.pump();

    expect(find.byType(ShimmerBox), findsWidgets);
    expect(find.byType(CircularProgressIndicator), findsNothing);

    pending.complete(const Success(null));
    await tester.pumpAndSettle();

    expect(find.byType(ShimmerBox), findsNothing);
  });

  testWidgets(
    'the makes dropdown is disabled with a spinner while the make list '
    'loads, then opens the picker sheet once it has loaded',
    (tester) async {
      final pending = Completer<Result<List<VehicleOption>>>();
      await pump(
        tester,
        repository: _FakeRepository(),
        catalog: _StallingCatalog(pending),
      );

      await tester.tap(find.text('Rəsmi nümayəndəyəm (Distributor)'));
      await tester.pump();

      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      // Disabled while loading — tapping does nothing yet.
      await tester.tap(find.text('Seçin'));
      await tester.pump();
      expect(find.text('BMW'), findsNothing);

      pending.complete(const Success([VehicleOption(id: 'bmw', name: 'BMW')]));
      await tester.pumpAndSettle();

      expect(find.byType(CircularProgressIndicator), findsNothing);
      await tester.tap(find.text('Seçin'));
      await tester.pumpAndSettle();

      expect(find.text('BMW'), findsOneWidget);
    },
  );

  testWidgets(
    'shows the empty-state form when the caller has never applied, submit '
    'stays disabled until every required field and a WhatsApp number are present',
    (tester) async {
      await pump(tester, repository: _FakeRepository());

      expect(find.text('Şirkət adı'), findsOneWidget);
      expect(find.text('Müraciət edən şəxsin adı'), findsOneWidget);
      expect(find.text('Qısa təsvir'), findsOneWidget);
      expect(find.text('Fiziki salonum var'), findsNothing);
      expect(find.text('Rəsmi nümayəndəyəm (Distributor)'), findsOneWidget);
      final submitButton = tester.widget<FilledButton>(
        find.widgetWithText(FilledButton, 'Müraciəti göndər'),
      );
      expect(submitButton.onPressed, isNull, reason: 'no fields filled in yet');
    },
  );

  testWidgets(
    'the form is grouped into "Applicant" and "Showroom" sections; the salon '
    'phone, address and services are sent with the application',
    (tester) async {
      final repo = _FakeRepository();
      await pump(tester, repository: repo);

      // Sectioned — applicant vs business, not a flat list.
      expect(find.text('Müraciət edən şəxs'), findsOneWidget);
      expect(find.text('Avtosalon məlumatları'), findsOneWidget);
      // The salon phone and WhatsApp are distinct, both editable, in the business section.
      expect(
        find.widgetWithText(TextFormField, 'Avtosalonun əlaqə nömrəsi'),
        findsOneWidget,
      );
      expect(
        find.widgetWithText(TextFormField, 'WhatsApp nömrəsi'),
        findsOneWidget,
      );

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Müraciət edən şəxsin adı'),
        'Aygün Hüseynli',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Şirkət adı'),
        'Prime Auto MMC',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Avtosalonun əlaqə nömrəsi'),
        '0559998877',
      );
      // Addresses are a chip list now (multiple addresses) — its own "add"
      // input is a bare TextField, but so is every TextFormField's own
      // internal implementation, so it has to be scoped to ChipListField
      // specifically or `find.byType(TextField)` matches all of them.
      await tester.enterText(
        find.descendant(
          of: find.byType(ChipListField),
          matching: find.byType(TextField),
        ),
        'Nizami küç. 10',
      );
      await tester.tap(find.byIcon(Icons.add));
      await tester.pumpAndSettle();

      // "Kredit" lives in the collapsed "Ətraflı məlumat" group.
      await tester.tap(find.text('Ətraflı məlumat'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(SwitchListTile, 'Kredit'));
      await tester.pumpAndSettle();

      await tester.ensureVisible(
        find.widgetWithText(FilledButton, 'Müraciəti göndər'),
      );
      await tester.tap(find.widgetWithText(FilledButton, 'Müraciəti göndər'));
      await tester.pumpAndSettle();

      expect(repo.lastDraft, isNotNull);
      expect(repo.lastDraft!.phone, '0559998877');
      expect(repo.lastDraft!.address, 'Nizami küç. 10');
      expect(repo.lastDraft!.offersFinancing, isTrue);
      expect(repo.lastDraft!.offersTradeIn, isFalse);
    },
  );

  testWidgets('the make picker only appears after ticking official dealer', (
    tester,
  ) async {
    await pump(tester, repository: _FakeRepository());

    expect(find.text('Rəsmi təmsil etdiyiniz markalar'), findsNothing);

    await tester.tap(find.text('Rəsmi nümayəndəyəm (Distributor)'));
    await tester.pumpAndSettle();

    // The field itself (a closed dropdown, not a permanently-open chip
    // grid — 2026-09-05, istifadəçi: "grid formada göstərmə, multiselect
    // dropdown olsun").
    expect(find.text('Rəsmi təmsil etdiyiniz markalar'), findsOneWidget);
    expect(find.text('BMW'), findsNothing);

    await tester.tap(find.text('Seçin'));
    await tester.pumpAndSettle();

    expect(find.text('BMW'), findsOneWidget);
  });

  testWidgets(
    'selecting makes in the picker sheet and confirming updates the closed '
    "field's summary",
    (tester) async {
      await pump(tester, repository: _FakeRepository());
      await tester.tap(find.text('Rəsmi nümayəndəyəm (Distributor)'));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Seçin'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(CheckboxListTile, 'BMW'));
      await tester.pump();
      await tester.tap(find.text('Təsdiqlə (1)'));
      await tester.pumpAndSettle();

      // The closed field shows a compact "N seçildi" count, not the make
      // names themselves — those only ever show inside the open sheet.
      expect(find.text('1 seçildi'), findsOneWidget);
      expect(find.text('Seçin'), findsNothing);
      expect(find.text('BMW'), findsNothing);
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

  testWidgets('shows a clear, specific message when the account already has a '
      'business type — not the generic submit-error fallback', (tester) async {
    await pump(
      tester,
      repository: _FakeRepository(
        submitFailure: const ServerFailure(
          code: 'dealer.already_has_business_type',
          statusCode: 409,
        ),
      ),
    );

    final controller = ProviderScope.containerOf(
      tester.element(find.byType(BusinessApplicationScreen)),
    ).read(businessApplicationControllerProvider);
    controller
      ..applicantName = 'Rəşad Məmmədov'
      ..companyName = 'Avtoline Motors';
    await controller.submit();
    await tester.pumpAndSettle();

    expect(
      find.text(
        'Hesabınız artıq biznes tipinə malikdir. Digər tipə keçmək üçün '
        'hesabı silib yenidən müraciət etməlisiniz.',
      ),
      findsOneWidget,
    );
  });
}

final class _FakeCatalog
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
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
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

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

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}

final class _StallingCatalog
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  _StallingCatalog(this._pending);

  final Completer<Result<List<VehicleOption>>> _pending;

  @override
  Future<Result<List<VehicleOption>>> getMakes() => _pending.future;

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) =>
      throw UnimplementedError();

  @override
  Future<Result<String>> revealContactPhone(int id) =>
      throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) => throw UnimplementedError();

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}

final class _StallingRepository implements BusinessApplicationRepository {
  _StallingRepository(this._pending);

  final Completer<Result<BusinessApplication?>> _pending;

  @override
  Future<Result<BusinessApplication?>> getApplication() => _pending.future;

  @override
  Future<Result<BusinessApplication>> submit(BusinessApplicationDraft draft) =>
      throw UnimplementedError();

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) =>
      throw UnimplementedError();
}

final class _FakeRepository implements BusinessApplicationRepository {
  _FakeRepository({this.existing, this.submitFailure});

  final BusinessApplication? existing;
  final AppFailure? submitFailure;
  BusinessApplicationDraft? lastDraft;

  @override
  Future<Result<BusinessApplication?>> getApplication() async =>
      Success(existing);

  @override
  Future<Result<BusinessApplication>> submit(
    BusinessApplicationDraft draft,
  ) async {
    lastDraft = draft;
    if (submitFailure != null) return Failure(submitFailure!);
    return Success(
      BusinessApplication(
        companyName: draft.companyName,
        status: BusinessApplicationStatus.pending,
      ),
    );
  }

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) async =>
      const Success('https://cdn/uploaded.jpg');
}

/// Guest OTP round-trip for the inline sheet — any code verifies.
final class _FakeAuth implements AuthRepository {
  const _FakeAuth();

  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => Success(AuthUser(id: 42, phone: phone));

  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);

  @override
  Future<Result<AuthUser>> validateSession() => throw UnimplementedError();

  @override
  Future<Result<void>> logout() async => const Success(null);

  @override
  Future<Result<void>> logoutAll() async => const Success(null);

  @override
  Future<void> clearLocalSession() async {}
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
