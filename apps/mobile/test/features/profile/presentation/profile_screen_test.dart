import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_controller.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_screen.dart';

void main() {
  Future<void> pumpProfile(
    WidgetTester tester, {
    required AccountProfile profile,
  }) async {
    final session = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994123612964'));

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith((ref) => session),
          profileControllerProvider.overrideWith(
            (ref) =>
                ProfileController(_FakeProfileRepository(profile: profile))
                  ..load(),
          ),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const ProfileScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('an already-approved dealer sees their company identity, not an '
      '"apply to become a business" prompt for something they already are', (
    tester,
  ) async {
    await pumpProfile(
      tester,
      profile: const AccountProfile(
        id: 3572,
        phone: '+994123612964',
        role: 'DEALER',
        activeListings: 0,
        pendingListings: 0,
        totalListings: 0,
        canDeleteAccount: true,
        dealerId: 169,
        companyName: 'Berlin Avto Test',
        businessType: 'SHOWROOM',
        dealerVerified: true,
      ),
    );

    expect(find.text('Berlin Avto Test'), findsOneWidget);
    expect(find.text('Avtosalon'), findsOneWidget);
    expect(find.byIcon(Icons.verified), findsOneWidget);
    expect(
      find.text('Avtosalon və ya İdxalçı olun'),
      findsNothing,
      reason: 'must not invite an existing dealer to "become" a business',
    );
  });

  testWidgets(
    'an Importer dealer sees the Dashboard link but not Salon — importers '
    'have no public storefront, matching web\'s sidebar restriction',
    (tester) async {
      await pumpProfile(
        tester,
        profile: const AccountProfile(
          id: 3573,
          phone: '+994501112200',
          role: 'DEALER',
          activeListings: 0,
          pendingListings: 0,
          totalListings: 0,
          canDeleteAccount: true,
          dealerId: 170,
          companyName: 'Avtoline Import',
          businessType: 'IMPORTER',
          dealerVerified: true,
        ),
      );

      expect(find.text('Ümumi baxış'), findsOneWidget);
      expect(find.text('Salon profili'), findsNothing);
    },
  );

  testWidgets('a plain buyer sees the "become a business" entry and no dealer '
      'identity card', (tester) async {
    await pumpProfile(
      tester,
      profile: const AccountProfile(
        id: 1,
        phone: '+994501234567',
        role: 'BUYER',
        activeListings: 0,
        pendingListings: 0,
        totalListings: 0,
        canDeleteAccount: true,
      ),
    );

    expect(find.text('Avtosalon və ya İdxalçı olun'), findsOneWidget);
    expect(find.byIcon(Icons.storefront), findsNothing);
  });

  testWidgets(
    'personal fields and account deletion are not on the main screen at '
    'all — only a "Şəxsi profil" entry that leads to a dedicated screen',
    (tester) async {
      await pumpProfile(
        tester,
        profile: const AccountProfile(
          id: 3572,
          phone: '+994123612964',
          role: 'DEALER',
          activeListings: 0,
          pendingListings: 0,
          totalListings: 0,
          canDeleteAccount: true,
          dealerId: 169,
          companyName: 'Berlin Avto Test',
          businessType: 'SHOWROOM',
          dealerVerified: true,
          firstName: 'Rahib',
        ),
      );

      expect(find.text('Şəxsi profil'), findsOneWidget);
      expect(
        find.text('Hesabı sil'),
        findsNothing,
        reason:
            'deletion must live behind the Şəxsi profil entry, not be '
            'visible on the first screen a user lands on',
      );
      expect(
        find.widgetWithText(TextFormField, 'Ad'),
        findsNothing,
        reason: 'the name/email form belongs on the dedicated screen too',
      );
    },
  );
}

final class _FakeProfileRepository implements ProfileRepository {
  _FakeProfileRepository({AccountProfile? profile})
    : profile =
          profile ??
          const AccountProfile(
            id: 42,
            phone: '+994501234567',
            role: 'buyer',
            activeListings: 0,
            pendingListings: 0,
            totalListings: 0,
            canDeleteAccount: true,
          );

  final AccountProfile profile;

  @override
  Future<Result<AccountProfile>> getProfile() async => Success(profile);

  @override
  Future<Result<AccountProfile>> updateProfile(AccountProfileDraft draft) =>
      getProfile();

  @override
  Future<Result<void>> sendDeletionOtp() async => const Success(null);

  @override
  Future<Result<void>> deleteAccount(String code) async => const Success(null);
}

final class _Auth implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);
  @override
  Future<void> clearLocalSession() async {}
  @override
  Future<Result<void>> logout() async => const Success(null);
  @override
  Future<Result<void>> logoutAll() async => const Success(null);
  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);
  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Success(AuthUser(id: 1, phone: '+994501234567'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 1, phone: '+994501234567'));
}
