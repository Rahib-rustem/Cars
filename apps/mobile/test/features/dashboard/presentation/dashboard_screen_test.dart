import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_providers.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_controller.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';

void main() {
  Future<void> pump(
    WidgetTester tester, {
    required DashboardRepository repository,
    bool authenticated = true,
  }) async {
    tester.view.physicalSize = const Size(400, 2400);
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
          dashboardRepositoryProvider.overrideWithValue(repository),
          sessionControllerProvider.overrideWith((ref) => session),
          profileControllerProvider.overrideWith(
            (ref) => ProfileController(_FakeProfileRepository())..load(),
          ),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const DashboardScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'an anonymous caller sees a sign-in prompt instead of the overview',
    (tester) async {
      await pump(tester, repository: _FakeRepository(), authenticated: false);

      expect(find.text('Daxil ol'), findsOneWidget);
      expect(find.text('Elanlarım'), findsNothing);
    },
  );

  testWidgets('renders KPI cards and the recent listing without inquiries', (
    tester,
  ) async {
    await pump(
      tester,
      repository: _FakeRepository(
        stats: const DealerStats(
          activeListings: 3,
          pendingListings: 0,
          totalViews: 8,
          inquiriesThisMonth: 0,
        ),
        listings: const [
          DashboardListing(
            id: 501,
            make: 'Toyota',
            model: 'Camry',
            year: 2026,
            status: ManagedListingStatus.active,
          ),
        ],
        inquiries: const [
          InquiryThread(
            id: 9,
            role: InquiryRole.seller,
            messages: [],
            read: false,
            canSend: true,
            awaitingYourReply: false,
            contactName: 'Elvin',
            preview: 'Salam, hələ satılırmı?',
          ),
        ],
      ),
    );

    expect(find.text('3'), findsOneWidget);
    expect(find.text('8'), findsOneWidget);
    expect(find.textContaining('Toyota Camry'), findsOneWidget);
    expect(find.text('Elvin'), findsNothing);
    expect(find.text('Salam, hələ satılırmı?'), findsNothing);
  });

  testWidgets(
    'a failed hidden inquiries request does not affect visible dashboard',
    (tester) async {
      await pump(
        tester,
        repository: _FakeRepository(
          stats: const DealerStats(
            activeListings: 3,
            pendingListings: 0,
            totalViews: 8,
            inquiriesThisMonth: 0,
          ),
          inquiriesError: const UnexpectedFailure(),
        ),
      );

      expect(find.text('3'), findsOneWidget);
      expect(find.text('Yenidən yoxla'), findsNothing);
    },
  );

  testWidgets('a failed stats section shows a retry without inquiry content', (
    tester,
  ) async {
    await pump(
      tester,
      repository: _FakeRepository(
        statsError: const UnexpectedFailure(),
        inquiries: const [
          InquiryThread(
            id: 9,
            role: InquiryRole.seller,
            messages: [],
            read: false,
            canSend: true,
            awaitingYourReply: false,
            contactName: 'Elvin',
            preview: 'Salam, hələ satılırmı?',
          ),
        ],
      ),
    );

    expect(find.text('Yenidən yoxla'), findsOneWidget);
    expect(find.text('Elvin'), findsNothing);
  });

  testWidgets('empty sections show the localized empty state', (tester) async {
    await pump(
      tester,
      repository: _FakeRepository(
        stats: const DealerStats(
          activeListings: 0,
          pendingListings: 0,
          totalViews: 0,
          inquiriesThisMonth: 0,
        ),
      ),
    );

    expect(find.text('Nəticə yoxdur.'), findsOneWidget);
  });

  testWidgets('activity cards: last 7 days vs the 7 before, then 30 days', (
    tester,
  ) async {
    final repository = _FakeRepository(
      stats: const DealerStats(
        activeListings: 3,
        pendingListings: 0,
        totalViews: 8,
        inquiriesThisMonth: 0,
        current: ListingStatsTotals(
          views: 150,
          phoneReveals: 12,
          favorites: 0,
          inquiries: 3,
        ),
        previous: ListingStatsTotals(
          views: 100,
          phoneReveals: 16,
          favorites: 0,
          inquiries: 0,
        ),
      ),
    );
    await pump(tester, repository: repository);

    expect(find.text('Elanlarınızın fəaliyyəti'), findsOneWidget);
    expect(find.text('150'), findsOneWidget);
    expect(find.text('▲ 50% əvvəlki dövrə görə'), findsOneWidget);
    expect(find.text('▼ 25% əvvəlki dövrə görə'), findsOneWidget);
    expect(find.text('yeni · əvvəlki dövrə görə'), findsOneWidget);
    expect(find.text('dəyişməyib'), findsOneWidget);

    await tester.tap(find.text('Son 30 gün'));
    await tester.pumpAndSettle();

    expect(repository.periodsAsked.last, StatsPeriod.d30);
    expect(find.text('400'), findsOneWidget);
    expect(find.text('▲ 200% əvvəlki dövrə görə'), findsOneWidget);
  });
}

final class _FakeRepository implements DashboardRepository {
  _FakeRepository({
    this.stats,
    this.statsError,
    this.listings = const [],
    this.inquiries = const [],
    this.inquiriesError,
  });

  final DealerStats? stats;
  final AppFailure? statsError;
  final List<DashboardListing> listings;
  final List<InquiryThread> inquiries;
  final AppFailure? inquiriesError;

  final List<StatsPeriod> periodsAsked = [];

  @override
  Future<Result<DealerStats>> getStats({
    StatsPeriod period = StatsPeriod.d7,
  }) async {
    periodsAsked.add(period);
    if (statsError != null) return Failure(statsError!);
    final base = stats!;
    return Success(
      period == StatsPeriod.d30
          ? DealerStats(
              activeListings: base.activeListings,
              pendingListings: base.pendingListings,
              totalViews: base.totalViews,
              inquiriesThisMonth: base.inquiriesThisMonth,
              period: StatsPeriod.d30,
              current: const ListingStatsTotals(
                views: 400,
                phoneReveals: 30,
                favorites: 6,
                inquiries: 9,
              ),
              previous: const ListingStatsTotals(
                views: 400,
                phoneReveals: 10,
                favorites: 3,
                inquiries: 9,
              ),
            )
          : base,
    );
  }

  @override
  Future<Result<ListingDailyStats>> getListingStats(
    int id, {
    int days = 30,
  }) async => throw StateError('not used by the dashboard');

  @override
  Future<Result<List<DashboardListing>>> getRecentListings() async =>
      Success(listings);

  @override
  Future<Result<List<InquiryThread>>> getRecentInquiries() async =>
      inquiriesError != null ? Failure(inquiriesError!) : Success(inquiries);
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

final class _FakeProfileRepository implements ProfileRepository {
  const _FakeProfileRepository();

  @override
  Future<Result<AccountProfile>> getProfile() async => const Success(
    AccountProfile(
      id: 3572,
      phone: '+994123612964',
      role: 'DEALER',
      companyName: 'Berlin Avto Test',
      activeListings: 0,
      pendingListings: 0,
      totalListings: 0,
      canDeleteAccount: true,
    ),
  );

  @override
  Future<Result<AccountProfile>> updateProfile(AccountProfileDraft draft) =>
      getProfile();

  @override
  Future<Result<void>> sendDeletionOtp() async => const Success(null);

  @override
  Future<Result<void>> deleteAccount(String code) async => const Success(null);
}
