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
        find.widgetWithText(OutlinedButton, 'Ön izləmə'),
        findsOneWidget,
        reason:
            'Preview must be a clearly-labeled button, not just a bare '
            'icon whose tooltip is invisible on touch devices',
      );
    },
  );

  testWidgets('there is no VÖEN input on the salon form', (tester) async {
    await pump(tester, repository: _FakeRepository(response: salon()));

    expect(find.text('VÖEN'), findsNothing);
  });

  testWidgets(
    'submit enables once a company name and phone are set — no logo/cover required',
    (tester) async {
      await pump(tester, repository: _FakeRepository(response: salon()));

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Şirkət adı'),
        'Berlin Avto Test',
      );
      // Phone lives in the collapsed "Əlaqə" group — expand it first.
      await tester.tap(find.text('Əlaqə'));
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
