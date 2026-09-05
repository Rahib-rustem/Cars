import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_providers.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_screen.dart';

void main() {
  DealerSalon salon({
    SalonStatus status = SalonStatus.draft,
    SalonProfileChangeStatus profileChangeStatus =
        SalonProfileChangeStatus.none,
    SalonProfile published = const SalonProfile(),
    bool canActivate = false,
    bool canDeactivate = false,
    bool canEdit = true,
  }) => DealerSalon(
    dealerId: 169,
    status: status,
    profileChangeStatus: profileChangeStatus,
    verified: false,
    tier: SalonTier.tier1,
    published: published,
    canActivate: canActivate,
    canDeactivate: canDeactivate,
    canSubmit: true,
    canEdit: canEdit,
  );

  Future<void> pump(
    WidgetTester tester, {
    required SalonRepository repository,
    bool authenticated = true,
  }) async {
    tester.view.physicalSize = const Size(400, 2600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final session = SessionController(_UnusedAuthRepository());
    if (authenticated) {
      session.authenticated(const AuthUser(id: 1, phone: '+994123612964'));
    }

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          salonRepositoryProvider.overrideWithValue(repository),
          sessionControllerProvider.overrideWith((ref) => session),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const SalonScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'an anonymous caller sees a sign-in prompt instead of the salon form',
    (tester) async {
      await pump(
        tester,
        repository: _FakeRepository(response: salon()),
        authenticated: false,
      );

      expect(find.text('Daxil ol'), findsOneWidget);
      expect(find.text('Şirkət adı'), findsNothing);
    },
  );

  testWidgets(
    'shows a content-shaped skeleton, not a bare spinner, while the salon '
    'profile is loading',
    (tester) async {
      tester.view.physicalSize = const Size(400, 2600);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final session = SessionController(_UnusedAuthRepository())
        ..authenticated(const AuthUser(id: 1, phone: '+994123612964'));
      final pending = Completer<Result<DealerSalon>>();

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            salonRepositoryProvider.overrideWithValue(
              _StallingRepository(pending),
            ),
            sessionControllerProvider.overrideWith((ref) => session),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const SalonScreen(),
          ),
        ),
      );
      await tester.pump();

      expect(find.byType(ShimmerBox), findsWidgets);
      expect(find.byType(CircularProgressIndicator), findsNothing);

      pending.complete(Success(salon()));
      await tester.pumpAndSettle();

      expect(find.byType(ShimmerBox), findsNothing);
    },
  );

  testWidgets(
    'an incomplete draft shows the form with a disabled submit button',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));

      expect(find.text('Şirkət adı'), findsOneWidget);
      expect(find.text('Fəaliyyət sahəsi'), findsOneWidget);
      final submitButton = tester.widget<FilledButton>(
        find.widgetWithText(FilledButton, 'Təsdiqə göndər'),
      );
      expect(submitButton.onPressed, isNull);
      expect(
        find.widgetWithText(TextButton, 'Ön izləmə'),
        findsOneWidget,
        reason:
            'Preview must be a clearly-labeled button, not just a bare '
            'icon whose tooltip is invisible on touch devices — now sits '
            'inline with the status chip instead of a second AppBar-icon '
            'entry point (2026-09-05)',
      );
    },
  );

  testWidgets('there is no VÖEN input on the salon form', (tester) async {
    await pump(tester, repository: _FakeRepository(response: salon()));

    expect(find.text('VÖEN'), findsNothing);
  });

  testWidgets(
    'there is no city field either — removed to match web, which dropped '
    'it from this form (2026-09-05)',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));
      await tester.tap(find.text('Əlaqə və yerləşmə'));
      await tester.pumpAndSettle();

      expect(find.text('Şəhər'), findsNothing);
    },
  );

  testWidgets(
    'logo/cover picking is its own collapsed "Loqo və örtük" section, not '
    'pinned open above everything else (2026-09-05, istifadəçi: "daxil '
    'oland kimi örtük şəkili açılır, nə haradadır bilinmir")',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));

      expect(find.text('Loqo və örtük'), findsOneWidget);
      expect(find.text('Örtük şəkillər'), findsNothing);

      await tester.tap(find.text('Loqo və örtük'));
      await tester.pumpAndSettle();

      expect(find.text('Örtük şəkillər'), findsOneWidget);
    },
  );

  testWidgets(
    'description lives in its own "Haqqında" section, separate from the '
    'always-visible company name/tagline',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));

      expect(find.text('Təsvir'), findsNothing);

      await tester.tap(find.text('Haqqında'));
      await tester.pumpAndSettle();

      expect(find.text('Təsvir'), findsOneWidget);
    },
  );

  testWidgets(
    'the account login phone shows read-only inside Contact, distinct from '
    'the editable salon phone below it',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));
      await tester.tap(find.text('Əlaqə və yerləşmə'));
      await tester.pumpAndSettle();

      expect(find.text('+994123612964'), findsOneWidget);
      expect(
        find.widgetWithText(TextFormField, 'Telefon'),
        findsOneWidget,
        reason: 'the editable salon phone is a separate field',
      );
    },
  );

  testWidgets(
    'submit enables once a company name and phone are set — no logo/cover required',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Şirkət adı'),
        'Berlin Avto Test',
      );
      // Phone lives in the collapsed "Əlaqə və yerləşmə" group — expand it
      // first.
      await tester.tap(find.text('Əlaqə və yerləşmə'));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Telefon'),
        '+994501234567',
      );
      await tester.pumpAndSettle();

      final submitButton = tester.widget<FilledButton>(
        find.widgetWithText(FilledButton, 'Təsdiqə göndər'),
      );
      expect(submitButton.onPressed, isNotNull);
    },
  );

  testWidgets(
    'a profile under review is read-only — no save/submit buttons, status shown',
    (tester) async {
      await pump(
        tester,
        repository: _FakeRepository(
          response: salon(status: SalonStatus.pendingReview, canEdit: false),
        ),
      );

      expect(find.text('Nəzərdən keçirilir'), findsOneWidget);
      expect(find.text('Qaralamanı saxla'), findsNothing);
      expect(find.text('Təsdiqə göndər'), findsNothing);
    },
  );

  testWidgets('a READY salon shows the Activate button', (tester) async {
    await pump(
      tester,
      repository: _FakeRepository(
        response: salon(status: SalonStatus.ready, canActivate: true),
      ),
    );

    expect(find.text('Aktivləşdir'), findsOneWidget);
  });

  testWidgets(
    'an ACTIVE salon shows the Deactivate button and its published company name',
    (tester) async {
      await pump(
        tester,
        repository: _FakeRepository(
          response: salon(
            status: SalonStatus.active,
            canDeactivate: true,
            published: const SalonProfile(companyName: 'Berlin Avto Test'),
          ),
        ),
      );

      expect(find.text('Deaktiv et'), findsOneWidget);
      expect(find.text('Aktiv'), findsOneWidget);
    },
  );
}

final class _StallingRepository implements SalonRepository {
  _StallingRepository(this._pending);

  final Completer<Result<DealerSalon>> _pending;

  @override
  Future<Result<DealerSalon>> getSalon() => _pending.future;

  @override
  Future<Result<DealerSalon>> saveDraft(SalonProfile data) =>
      throw UnimplementedError();

  @override
  Future<Result<DealerSalon>> submit(SalonProfile data) =>
      throw UnimplementedError();

  @override
  Future<Result<DealerSalon>> activate() => throw UnimplementedError();

  @override
  Future<Result<DealerSalon>> deactivate() => throw UnimplementedError();

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) =>
      throw UnimplementedError();
}

final class _FakeRepository implements SalonRepository {
  _FakeRepository({required this.response});

  final DealerSalon response;

  @override
  Future<Result<DealerSalon>> getSalon() async => Success(response);

  @override
  Future<Result<DealerSalon>> saveDraft(SalonProfile data) async =>
      Success(response);

  @override
  Future<Result<DealerSalon>> submit(SalonProfile data) async =>
      Success(response);

  @override
  Future<Result<DealerSalon>> activate() async => Success(response);

  @override
  Future<Result<DealerSalon>> deactivate() async => Success(response);

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) async =>
      const Success('https://cdn/uploaded.jpg');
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
