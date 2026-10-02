import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';

/// Drives the full buyer lifecycle against a real, running dev backend:
/// login (SMS OTP) -> favorite a listing -> send an inquiry -> save profile
/// -> delete account. The dev backend must run with `OTP_EXPOSE_CODE=true`
/// (mirrors apps/e2e/tests/public/helpers/auth.ts) so the OTP code can be
/// read from the API response instead of a real SMS/Telegram delivery.
///
/// Push deep-link routing is covered separately by
/// test/features/notifications/application/notification_navigation_coordinator_test.dart —
/// a real OS notification tap cannot be driven from an automated test.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('login, favorite, inquiry, profile save and account deletion', (
    tester,
  ) async {
    final phone = _randomPhone();
    final capturedOtp = _CapturedOtp();

    final container = ProviderContainer(
      overrides: [
        appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
      ],
    );
    addTearDown(container.dispose);
    container
        .read(dioProvider)
        .interceptors
        .add(
          InterceptorsWrapper(
            onResponse: (response, handler) {
              final path = response.requestOptions.path;
              if (path.endsWith('/otp/send') ||
                  path.endsWith('/deletion/otp')) {
                final code = response.data is Map
                    ? (response.data as Map)['code'] as String?
                    : null;
                if (code != null) capturedOtp.value = code;
              }
              handler.next(response);
            },
          ),
        );

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const AvtolineApp(),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 1));

    // ── Login ────────────────────────────────────────────────────────────
    await tester.tap(find.text('Daxil ol'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField).first, phone);
    await tester.tap(find.text('Kodu göndər'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    expect(
      capturedOtp.value,
      isNotNull,
      reason:
          'dev backend must run with OTP_EXPOSE_CODE=true to expose the code',
    );
    await tester.enterText(
      find.byType(TextFormField).first,
      capturedOtp.value!,
    );
    await tester.tap(find.text('Təsdiqlə'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    // ── Favorite the first catalog listing ─────────────────────────────
    expect(
      find.byType(CatalogListingCard),
      findsWidgets,
      reason: 'dev catalog must have at least one active listing',
    );
    await tester.tap(find.byType(FavoriteButton).first);
    await tester.pumpAndSettle(const Duration(seconds: 1));

    // ── Open the listing and send an inquiry ───────────────────────────
    await tester.tap(find.byType(CatalogListingCard).first);
    await tester.pumpAndSettle(const Duration(seconds: 1));

    // "Mesaj" lives in the bottom contact bar now (SellerContactBar/
    // DealerContactBar), not a dedicated InquiryStartButton — opens the
    // same write-first-then-auth-at-submit compose flow via
    // openSellerMessageSheet (rendered as an icon+label button, not an
    // icon-only tooltip button).
    await tester.tap(find.text('Mesaj'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Salam, hələ satılırmı?');
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mesajı göndər'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    // ── Save the profile ─────────────────────────────────────────────
    container.read(appRouterProvider).go('/profile');
    await tester.pumpAndSettle(const Duration(seconds: 1));

    await tester.enterText(find.byType(TextFormField).first, 'Test İstifadəçi');
    await tester.tap(find.text('Dəyişiklikləri yadda saxla'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    expect(find.text('Profil məlumatları yeniləndi.'), findsOneWidget);

    // ── Delete the account ───────────────────────────────────────────
    await tester.ensureVisible(find.text('Hesabı sil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Hesabı sil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Kod göndər'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    expect(capturedOtp.value, isNotNull);
    await tester.enterText(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.byType(TextField),
      ),
      capturedOtp.value!,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Həmişəlik sil'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    expect(
      find.text('Daxil ol'),
      findsOneWidget,
      reason: 'signed out after deletion',
    );
  });
}

class _CapturedOtp {
  String? value;
}

String _randomPhone() {
  final random = Random();
  final digits = List.generate(9, (_) => random.nextInt(10)).join();
  return '+994$digits';
}
