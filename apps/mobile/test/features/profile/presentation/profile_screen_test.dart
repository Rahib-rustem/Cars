import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_consent_store.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_providers.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_controller.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_screen.dart';

void main() {
  testWidgets(
    'deleting the account revokes push, clears drafts/consent and lands on home',
    (tester) async {
      final devices = _Devices();
      final drafts = _Drafts();
      final consent = _Consent();
      final session = SessionController(_Auth())
        ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
      final coordinator = PushLifecycleCoordinator(
        session: session,
        messaging: _Messaging(),
        devices: devices,
        locale: () => 'az',
      );

      final router = GoRouter(
        initialLocation: '/profile',
        routes: [
          GoRoute(path: '/', builder: (_, _) => const _HomeStub()),
          GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen()),
        ],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            sessionControllerProvider.overrideWith((ref) => session),
            pushLifecycleCoordinatorProvider.overrideWith((ref) => coordinator),
            listingDraftStoreProvider.overrideWith((ref) => drafts),
            telemetryConsentStoreProvider.overrideWith((ref) => consent),
            profileControllerProvider.overrideWith(
              (ref) => ProfileController(_FakeProfileRepository())..load(),
            ),
          ],
          child: MaterialApp.router(
            routerConfig: router,
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.dragUntilVisible(
        find.text('Hesabı sil'),
        find.byType(Scrollable).first,
        const Offset(0, -200),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Hesabı sil'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Kod göndər'));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.descendant(
          of: find.byType(AlertDialog),
          matching: find.byType(TextField),
        ),
        '123456',
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Həmişəlik sil'));
      await tester.pumpAndSettle();

      expect(find.byType(_HomeStub), findsOneWidget);
      expect(devices.revocations, 1);
      expect(drafts.clearedOwnerIds, [42]);
      expect(consent.cleared, isTrue);
      expect(session.status, SessionStatus.anonymous);
    },
  );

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

  testWidgets(
    'an already-approved dealer sees their company identity, not an '
    '"apply to become a business" prompt for something they already are',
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
    },
  );

  testWidgets(
    'a plain buyer sees the "become a business" entry and no dealer '
    'identity card',
    (tester) async {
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
    },
  );
}

class _HomeStub extends StatelessWidget {
  const _HomeStub();

  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('home-stub')));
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

final class _Messaging implements PushMessagingGateway {
  @override
  Future<bool> initialize() async => true;
  @override
  Future<PushPermission> permission() async => PushPermission.authorized;
  @override
  Future<PushPermission> requestPermission() async => PushPermission.authorized;
  @override
  Future<String?> token() async => 'token';
  @override
  Stream<String> get tokenRefreshes => const Stream.empty();
}

final class _Devices implements PushDeviceRepository {
  int revocations = 0;

  @override
  Future<Result<void>> register({
    required String token,
    required String locale,
  }) async => const Success(null);

  @override
  Future<Result<void>> revoke() async {
    revocations++;
    return const Success(null);
  }
}

final class _Drafts implements ListingDraftStore {
  final clearedOwnerIds = <int>[];

  @override
  Future<void> clear(int ownerId, {int? listingId}) async {}

  @override
  Future<void> clearAllForOwner(int ownerId) async {
    clearedOwnerIds.add(ownerId);
  }

  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async => null;

  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) async {}
}

final class _Consent implements TelemetryConsentStore {
  bool cleared = false;

  @override
  Future<bool> read() async => false;

  @override
  Future<void> write(bool enabled) async {}

  @override
  Future<void> clear() async {
    cleared = true;
  }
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
