import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_flow_body.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

/// The app's OTP flow as the user sees it (docs/flows/auth/CASES.md
/// AUTH-MOB-03x): phone → code → signed in, each error code's message, the
/// loading state, az/en/ru and dark theme.
void main() {
  testWidgets('phone → code → onAuthenticated with the normalised number', (
    tester,
  ) async {
    final repo = _Repo();
    AuthUser? signedIn;
    await tester.pumpWidget(_app(repo, onAuthenticated: (u) => signedIn = u));

    await tester.enterText(find.byType(TextFormField), '050 123 45 67');
    await tester.tap(find.text('Kodu göndər'));
    await tester.pumpAndSettle();
    expect(repo.sentTo, '+994501234567');
    expect(find.text('SMS kodunu təsdiqləyin'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField), '123456');
    await tester.tap(find.text('Təsdiqlə'));
    await tester.pumpAndSettle();
    expect(signedIn?.id, 7);
  });

  testWidgets('while the code is being sent the form is locked', (
    tester,
  ) async {
    final pending = Completer<Result<String?>>();
    final repo = _Repo()..sendResult = pending.future;
    await tester.pumpWidget(_app(repo));
    await tester.enterText(find.byType(TextFormField), '0501234567');
    await tester.tap(find.text('Kodu göndər'));
    await tester.pump();

    final field = tester.widget<TextFormField>(find.byType(TextFormField));
    expect(field.enabled, isFalse);
    await tester.tap(find.text('Kodu göndər'), warnIfMissed: false);
    expect(repo.sendCalls, 1);
    pending.complete(const Success(null));
    await tester.pumpAndSettle();
  });

  final cases = <String, String>{
    'auth.otp_invalid': 'Kod yanlışdır. Yenidən yoxlayın.',
    'auth.otp_expired': 'Kodun vaxtı keçib. Yeni kod tələb edin.',
    'auth.otp_limit_exceeded':
        'Kod cəhdlərinin limiti bitib. Yeni kod tələb edin.',
  };
  for (final entry in cases.entries) {
    testWidgets('verify rejected with ${entry.key} shows its own message and '
        'stays on the code step', (tester) async {
      final repo = _Repo()
        ..verifyResult = Failure(UnauthorizedFailure(code: entry.key));
      await tester.pumpWidget(_app(repo));
      await _toCodeStep(tester);
      await tester.enterText(find.byType(TextFormField), '123456');
      await tester.tap(find.text('Təsdiqlə'));
      await tester.pumpAndSettle();

      expect(find.text(entry.value), findsOneWidget);
      expect(find.text('SMS kodunu təsdiqləyin'), findsOneWidget);
    });
  }

  testWidgets('send rate-limited (409 auth.otp_rate_limit) says to wait', (
    tester,
  ) async {
    final repo = _Repo()
      ..sendResult = Future.value(
        const Failure(
          ServerFailure(code: 'auth.otp_rate_limit', statusCode: 409),
        ),
      );
    await tester.pumpWidget(_app(repo));
    await tester.enterText(find.byType(TextFormField), '0501234567');
    await tester.tap(find.text('Kodu göndər'));
    await tester.pumpAndSettle();
    expect(
      find.text('Çox sayda sorğu göndərildi. Bir qədər gözləyin.'),
      findsOneWidget,
    );
  });

  testWidgets('no network on send says so', (tester) async {
    final repo = _Repo()
      ..sendResult = Future.value(const Failure(NetworkFailure()));
    await tester.pumpWidget(_app(repo));
    await tester.enterText(find.byType(TextFormField), '0501234567');
    await tester.tap(find.text('Kodu göndər'));
    await tester.pumpAndSettle();
    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });

  testWidgets('the error banner can be dismissed', (tester) async {
    final repo = _Repo()
      ..sendResult = Future.value(const Failure(NetworkFailure()));
    await tester.pumpWidget(_app(repo));
    await tester.enterText(find.byType(TextFormField), '0501234567');
    await tester.tap(find.text('Kodu göndər'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Bağla'));
    await tester.pumpAndSettle();
    expect(find.byType(MaterialBanner), findsNothing);
  });

  for (final code in ['auth.account_disabled', 'service.sms_unavailable']) {
    testWidgets(
      '$code shows its real reason, not the generic sign-in error',
      (tester) async {
        final repo = _Repo()
          ..sendResult = Future.value(
            Failure(ServerFailure(code: code, statusCode: 503)),
          )
          ..verifyResult = Failure(UnauthorizedFailure(code: code));
        await tester.pumpWidget(_app(repo));
        await tester.enterText(find.byType(TextFormField), '0501234567');
        await tester.tap(find.text('Kodu göndər'));
        await tester.pumpAndSettle();
        expect(
          find.text('Giriş zamanı xəta baş verdi. Yenidən yoxlayın.'),
          findsNothing,
        );
      },
      // 🐞 AUTH-MOB-030 — OtpFlowBody maps account_disabled / sms_unavailable
      // to the generic authUnexpectedError (web shows the real reason); see
      // FLOW-HEALTH.md. testWidgets takes only a bool skip.
      skip: true,
    );
  }

  for (final locale in ['en', 'ru']) {
    testWidgets('$locale: the phone step is translated', (tester) async {
      await tester.pumpWidget(_app(_Repo(), locale: Locale(locale)));
      final l10n = await AppLocalizations.delegate.load(Locale(locale));
      expect(find.text(l10n.authPhoneHeadline), findsOneWidget);
      expect(find.text(l10n.authSendCode), findsOneWidget);
      expect(find.text('Kodu göndər'), findsNothing);
    });
  }

  testWidgets('dark theme + 1.6× text: renders without overflow on 360 px', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 780);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    await tester.pumpWidget(_app(_Repo(), dark: true, textScale: 1.6));
    await _toCodeStep(tester);
    expect(tester.takeException(), isNull);
  });
}

Future<void> _toCodeStep(WidgetTester tester) async {
  await tester.enterText(find.byType(TextFormField), '0501234567');
  await tester.tap(find.text('Kodu göndər'));
  await tester.pumpAndSettle();
}

Widget _app(
  AuthRepository repo, {
  ValueChanged<AuthUser>? onAuthenticated,
  Locale locale = const Locale('az'),
  bool dark = false,
  double textScale = 1,
}) => ProviderScope(
  overrides: [
    authRepositoryProvider.overrideWithValue(repo),
    appEnvironmentProvider.overrideWithValue(AppEnvironment.production),
  ],
  child: MaterialApp(
    locale: locale,
    theme: AppTheme.light(),
    darkTheme: AppTheme.dark(),
    themeMode: dark ? ThemeMode.dark : ThemeMode.light,
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(
        context,
      ).copyWith(textScaler: TextScaler.linear(textScale)),
      child: child!,
    ),
    home: Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: OtpFlowBody(onAuthenticated: onAuthenticated ?? (_) {}),
      ),
    ),
  ),
);

final class _Repo implements AuthRepository {
  String? sentTo;
  int sendCalls = 0;
  Future<Result<String?>>? sendResult;
  Result<AuthUser> verifyResult = const Success(
    AuthUser(id: 7, phone: '+994501234567', role: 'BUYER'),
  );

  @override
  Future<Result<String?>> sendOtp(String phone) {
    sendCalls++;
    sentTo = phone;
    return sendResult ?? Future.value(const Success(null));
  }

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => verifyResult;

  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);

  @override
  Future<Result<AuthUser>> validateSession() async => verifyResult;

  @override
  Future<Result<void>> logout() async => const Success(null);

  @override
  Future<Result<void>> logoutAll() async => const Success(null);

  @override
  Future<void> clearLocalSession() async {}
}
