import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_page.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_controller.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_screen.dart';

void main() {
  late SessionController session;
  late _Devices devices;

  Future<void> pumpProfile(
    WidgetTester tester, {
    required AccountProfile profile,
  }) async {
    // The default 800x600 test surface clips the tool-card list to a
    // handful of items — ListView's sliver machinery never mounts an
    // Element for a child past the viewport + cache extent, so a card
    // scrolled out of that reach is invisible to find() even though it's
    // "in the tree" in the everyday sense. A dealer profile now renders
    // enough cards (dashboard/salon/favorites/dealer-directory/personal)
    // to exceed that by default.
    tester.view.physicalSize = const Size(400, 1400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    session = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994123612964'));
    devices = _Devices();
    final coordinator = PushLifecycleCoordinator(
      session: session,
      messaging: _Messaging(),
      devices: devices,
      locale: () => 'az',
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith((ref) => session),
          pushLifecycleCoordinatorProvider.overrideWith((ref) => coordinator),
          notificationsRepositoryProvider.overrideWithValue(
            const _FakeNotificationsRepository(),
          ),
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
      find.text('Avtosalon olun'),
      findsNothing,
      reason: 'must not invite an existing dealer to "become" a business',
    );
  });

  testWidgets('a plain buyer sees no dealer identity card and no business '
      'entry (that moved to the Salonlar banner)', (tester) async {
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

    expect(find.text('Avtosalon olun'), findsNothing);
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

  testWidgets('shows a content-shaped skeleton while loading — a bare spinner '
      'reserved almost no height, so the static sign-out button below it '
      'visibly jumped down once the real content replaced it', (tester) async {
    final auth = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    final pending = Completer<Result<AccountProfile>>();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith((ref) => auth),
          pushLifecycleCoordinatorProvider.overrideWith(
            (ref) => PushLifecycleCoordinator(
              session: auth,
              messaging: _Messaging(),
              devices: _Devices(),
              locale: () => 'az',
            ),
          ),
          notificationsRepositoryProvider.overrideWithValue(
            const _FakeNotificationsRepository(),
          ),
          profileControllerProvider.overrideWith(
            (ref) =>
                ProfileController(_StallingProfileRepository(pending))..load(),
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
    await tester.pump();

    expect(find.byType(ShimmerBox), findsWidgets);
    expect(find.byType(CircularProgressIndicator), findsNothing);
    // The sign-out button is already in its final place even before the
    // profile resolves — the skeleton reserves the space above it.
    expect(find.text('Çıxış et'), findsOneWidget);

    pending.complete(
      const Success(
        AccountProfile(
          id: 1,
          phone: '+994501234567',
          role: 'BUYER',
          activeListings: 0,
          pendingListings: 0,
          totalListings: 0,
          canDeleteAccount: true,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(ShimmerBox), findsNothing);
  });

  testWidgets(
    'a sign-out action sits at the bottom of the profile screen — moved '
    'here from Home — and tapping it revokes push and ends the session',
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

      await tester.ensureVisible(find.text('Çıxış et'));
      await tester.tap(find.text('Çıxış et'));
      await tester.pumpAndSettle();

      expect(devices.revoked, isTrue);
      expect(session.status, SessionStatus.anonymous);
    },
  );
}

final class _StallingProfileRepository implements ProfileRepository {
  _StallingProfileRepository(this._pending);

  final Completer<Result<AccountProfile>> _pending;

  @override
  Future<Result<AccountProfile>> getProfile() => _pending.future;

  @override
  Future<Result<AccountProfile>> updateProfile(AccountProfileDraft draft) =>
      _pending.future;

  @override
  Future<Result<void>> sendDeletionOtp() async => const Success(null);

  @override
  Future<Result<void>> deleteAccount(String code) async => const Success(null);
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

final class _Messaging implements PushMessagingGateway {
  @override
  Future<bool> initialize() async => true;
  @override
  Future<PushPermission> permission() async => PushPermission.notDetermined;
  @override
  Future<PushPermission> requestPermission() async => PushPermission.authorized;
  @override
  Future<String?> token() async => 'token';
  @override
  Stream<String> get tokenRefreshes => const Stream.empty();
}

final class _Devices implements PushDeviceRepository {
  bool revoked = false;

  @override
  Future<Result<void>> register({
    required String token,
    required String locale,
  }) async => const Success(null);

  @override
  Future<Result<void>> revoke() async {
    revoked = true;
    return const Success(null);
  }
}

final class _FakeNotificationsRepository implements NotificationsRepository {
  const _FakeNotificationsRepository();

  @override
  Future<Result<NotificationsPage>> getNotifications({
    int page = 0,
    int size = 20,
  }) async => const Success(
    NotificationsPage(
      items: [],
      page: 0,
      totalPages: 0,
      totalItems: 0,
      hasNextPage: false,
    ),
  );

  @override
  Future<Result<int>> getUnreadCount() async => const Success(0);

  @override
  Future<Result<void>> markRead(String id) async => const Success(null);

  @override
  Future<Result<void>> markAllRead() async => const Success(null);
}
