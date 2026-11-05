import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/platform/whatsapp_launcher.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_contact_bar.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Future<void> pumpBar(
    WidgetTester tester, {
    required PhoneDialer phoneDialer,
    required WhatsAppLauncher whatsappLauncher,
    String? location,
    DateTime? memberSince,
    int? activeListingCount,
  }) async {
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (context, _) => Scaffold(
            bottomNavigationBar: SellerContactBar(
              listingId: 42,
              listingTitle: 'Mercedes-Benz GLE 450 4MATIC',
              sellerName: 'Rahib Rustemzade',
              repository: _FakeRepository(),
              phoneDialer: phoneDialer,
              whatsappLauncher: whatsappLauncher,
              listingUri: Uri.parse(
                'https://avtoline.az/elanlar/42-mercedes-benz-gle-450-4matic-2025',
              ),
              location: location,
              memberSince: memberSince,
              activeListingCount: activeListingCount,
            ),
          ),
        ),
        GoRoute(
          path: '/auth/otp',
          builder: (_, _) => const Scaffold(body: Text('otp-screen')),
        ),
        GoRoute(
          path: '/inquiries/:inquiryId',
          builder: (context, state) => Scaffold(
            body: Text('inquiry-${state.pathParameters['inquiryId']}'),
          ),
        ),
      ],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authRepositoryProvider.overrideWithValue(_Auth()),
          sessionControllerProvider.overrideWith(
            (ref) => SessionController(_Auth())
              ..authenticated(const AuthUser(id: 7, phone: '+994501112233')),
          ),
          inquiriesRepositoryProvider.overrideWithValue(
            _FakeInquiriesRepository(),
          ),
        ],
        child: MaterialApp.router(
          routerConfig: router,
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('Zəng et reveals the phone and dials it directly, no sheet', (
    tester,
  ) async {
    final phoneDialer = _FakePhoneDialer();
    await pumpBar(
      tester,
      phoneDialer: phoneDialer,
      whatsappLauncher: _FakeWhatsAppLauncher(),
    );

    await tester.tap(find.text('Zəng et'));
    await tester.pumpAndSettle();

    expect(phoneDialer.calls, ['+994501234567']);
    expect(find.text('Satıcı haqqında'), findsNothing);
  });

  testWidgets('Mesaj opens the compose flow directly, no sheet', (
    tester,
  ) async {
    await pumpBar(
      tester,
      phoneDialer: _FakePhoneDialer(),
      whatsappLauncher: _FakeWhatsAppLauncher(),
    );

    await tester.tap(find.text('Mesaj'));
    await tester.pumpAndSettle();

    expect(find.text('Mesajı göndər'), findsOneWidget);
    expect(find.text('Satıcı haqqında'), findsNothing);
  });

  testWidgets(
    'tapping the identity row opens the info sheet with the seller\'s '
    'stats, and WhatsApp is only reachable from there',
    (tester) async {
      final whatsappLauncher = _FakeWhatsAppLauncher();
      await pumpBar(
        tester,
        phoneDialer: _FakePhoneDialer(),
        whatsappLauncher: whatsappLauncher,
        location: 'Bakı',
        memberSince: DateTime(2022),
        activeListingCount: 3,
      );

      expect(find.text('WhatsApp-da yazın'), findsNothing);

      await tester.tap(find.text('Rahib Rustemzade'));
      await tester.pumpAndSettle();

      expect(find.text('Satıcı haqqında'), findsOneWidget);
      expect(find.text('Bakı'), findsOneWidget);

      await tester.tap(find.text('WhatsApp-da yazın'));
      await tester.pumpAndSettle();

      expect(whatsappLauncher.phone, '+994501234567');
      expect(
        whatsappLauncher.message,
        contains('Mercedes-Benz GLE 450 4MATIC'),
      );
      expect(
        whatsappLauncher.message,
        contains(
          'https://avtoline.az/elanlar/42-mercedes-benz-gle-450-4matic-2025',
        ),
      );
    },
  );
}

final class _FakePhoneDialer implements PhoneDialer {
  final List<String> calls = [];

  @override
  Future<bool> call(String phone) async {
    calls.add(phone);
    return true;
  }
}

final class _FakeWhatsAppLauncher implements WhatsAppLauncher {
  String? phone;
  String? message;

  @override
  Future<bool> open({required String phone, required String message}) async {
    this.phone = phone;
    this.message = message;
    return true;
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
      const Success(AuthUser(id: 7, phone: '+994501112233'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 7, phone: '+994501112233'));
}

final class _FakeInquiriesRepository implements InquiriesRepository {
  @override
  Future<Result<InquiryThread>> createInquiry(
    int listingId,
    String message,
  ) async => const Success(
    InquiryThread(
      id: 501,
      role: InquiryRole.buyer,
      messages: [],
      read: true,
      canSend: true,
      awaitingYourReply: false,
    ),
  );

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) =>
      throw UnimplementedError();
  @override
  Future<Result<InquiryThread>> getInquiry(int id) =>
      throw UnimplementedError();
  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) => throw UnimplementedError();
  @override
  Future<Result<InquiryThread>> markRead(int id) => throw UnimplementedError();
  @override
  Future<Result<int>> getUnreadCount() => throw UnimplementedError();
  @override
  Future<Result<String>> createRealtimeTicket() => throw UnimplementedError();
}

final class _FakeRepository implements CatalogRepository {
  @override
  Future<Result<String>> revealContactPhone(int id) async =>
      const Success('+994501234567');

  @override
  Future<Result<CatalogConfig>> getConfig() async =>
      const Success(CatalogConfig.fallback());
  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);
  @override
  Future<Result<List<VehicleOption>>> searchMakes(String query) async =>
      const Success([]);
  @override
  Future<Result<CatalogGroupedMakes>> getGroupedMakes() async =>
      const Success(CatalogGroupedMakes(popular: [], other: []));
  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);
  @override
  Future<Result<List<VehicleOption>>> searchModels(
    String makeId, {
    String query = '',
  }) async => const Success([]);
  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());
  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);
  @override
  Future<Result<void>> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) async => const Success(null);
  @override
  Future<Result<bool>> hasReportedListing(int id) async =>
      const Success(false);
  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();
  @override
  Future<Result<CatalogDetail>> getListing(int id) =>
      throw UnimplementedError();

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
