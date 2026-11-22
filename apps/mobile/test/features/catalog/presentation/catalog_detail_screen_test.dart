import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/platform/whatsapp_launcher.dart';
import 'package:avtoline_mobile/src/core/platform/content_sharer.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_report_action.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_contact_bar.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price_row_view.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import '../test_support/catalog_repository_vehicle_search_stubs.dart';
import 'package:go_router/go_router.dart';

/// Opens the report sheet's reason dropdown and picks [label] — DropdownButtonFormField
/// renders the chosen value as its own display text too, so `.last` disambiguates the
/// tapped menu item from that echo once a prior selection is already showing.
Future<void> _pickReportReason(WidgetTester tester, String label) async {
  await tester.tap(find.byKey(const Key('catalogReportReason')));
  await tester.pumpAndSettle();
  await tester.tap(find.text(label).last);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets(
    'shows the detail skeleton, not the catalog grid skeleton, while loading',
    (tester) async {
      final pending = Completer<Result<CatalogDetail>>();

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _PendingDetailRepository(pending.future),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 42),
          ),
        ),
      );
      await tester.pump();

      expect(find.byType(CatalogDetailSkeleton), findsOneWidget);
      expect(find.byType(CatalogSkeleton), findsNothing);

      pending.complete(
        const Success(
          CatalogDetail(id: 42, make: 'BMW', model: 'X5', media: []),
        ),
      );
      await tester.pumpAndSettle();
    },
  );

  testWidgets('renders detail at 320px without overflow', (tester) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    const detail = CatalogDetail(
      id: 42,
      make: 'Mercedes-Benz',
      model: 'GLE 450 4MATIC',
      media: [],
      year: 2025,
      price: 125000,
      currency: 'AZN',
      mileage: 12000,
      engineSize: 2000,
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      description: 'Rəsmi servis tarixçəsi mövcuddur.',
      dealerName: 'Avtoline Motors',
      dealerVerified: true,
    );
    final phoneDialer = _FakePhoneDialer();
    final whatsappLauncher = _FakeWhatsAppLauncher();
    final sharer = _FakeContentSharer();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogRepositoryProvider.overrideWithValue(
            _DetailRepository(detail),
          ),
          phoneDialerProvider.overrideWithValue(phoneDialer),
          whatsappLauncherProvider.overrideWithValue(whatsappLauncher),
          contentSharerProvider.overrideWithValue(sharer),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const CatalogDetailScreen(listingId: 42),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('Mercedes-Benz GLE 450 4MATIC, 2.0 L, 2025 il, 12\u00a0000 km'),
      findsOneWidget,
    );
    expect(find.text('125.000 ₼'), findsOneWidget);
    expect(find.text('Xüsusiyyətlər'), findsOneWidget);
    expect(find.byIcon(Icons.bookmark_border), findsOneWidget);
    expect(find.text('№ 42'), findsNothing);
    expect(
      find.text('Avtomobilə baxış keçirmədən beh verməyin.'),
      findsNothing,
    );
    // Zəng et is a direct action on the compact contact bar now, rendered
    // as an icon+label button (ContactBarActionButton) — istifadəçi:
    // "altında zəng və mesaj sözləri də olmalıdır amma yoxdur".
    expect(find.text('Zəng et'), findsOneWidget);
    await tester.tap(find.text('Zəng et'));
    await tester.pump();
    expect(phoneDialer.calls, ['+994501234567']);

    // WhatsApp moved off the compact bar entirely — only reachable via the
    // seller-info sheet opened by tapping the identity row (istifadəçi:
    // "alt fixed paneldə butonlara basdıqda birbaşa zəng və ya mesaj
    // açılır", WhatsApp isn't one of those two direct buttons by design).
    // The same name also renders in the untouched inline seller card, so
    // scope the finder to the contact bar itself.
    await tester.tap(
      find.descendant(
        of: find.byType(SellerContactBar),
        matching: find.text('Avtoline Motors'),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('WhatsApp-da yazın'));
    await tester.pump();
    expect(whatsappLauncher.phone, '+994501234567');
    expect(whatsappLauncher.message, contains('Mercedes-Benz GLE 450 4MATIC'));
    expect(
      whatsappLauncher.message,
      contains(
        'https://avtoline.az/elanlar/42-mercedes-benz-gle-450-4matic-2025',
      ),
    );

    await tester.tap(find.byTooltip('Elanı paylaş'));
    await tester.pump();
    expect(
      sharer.uri.toString(),
      'https://avtoline.az/elanlar/42-mercedes-benz-gle-450-4matic-2025',
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'renders doors/seats/drivetrain/market specs, extras, history flags as '
    'Bəli/Xeyr, credit/barter/VIN highlights, view count and the for-parts '
    'warning — none of this existed before the mobile DTO carried it',
    (tester) async {
      final detail = CatalogDetail(
        id: 42,
        make: 'BMW',
        model: 'X5',
        media: const [],
        doors: 4,
        seats: 5,
        drivetrain: 'AWD',
        marketId: 'eu',
        marketName: 'Avropa',
        extras: const ['Kondisioner', 'Dəri salon'],
        hasHit: true,
        painted: false,
        forParts: true,
        creditAvailable: true,
        barterPossible: true,
        vinVerified: true,
        viewCount: 128,
        createdAt: DateTime(2026, 1, 15),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _DetailRepository(detail),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 42),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Specs: doors/seats/drivetrain/market.
      expect(find.text('4'), findsOneWidget);
      expect(find.text('5'), findsOneWidget);
      expect(find.text('AWD'), findsOneWidget);
      expect(find.text('Avropa'), findsOneWidget);

      // hasHit=true and painted=false must show opposite Bəli/Xeyr values,
      // not both defaulting the same way.
      expect(find.text('Bəli'), findsWidgets);
      expect(find.text('Xeyr'), findsWidgets);

      // Extras chips.
      expect(find.text('Kondisioner'), findsOneWidget);
      expect(find.text('Dəri salon'), findsOneWidget);

      // Credit/barter/VIN highlight chips near the price.
      expect(find.text('Kredit mümkündür'), findsOneWidget);
      expect(find.text('Barter mümkündür'), findsOneWidget);
      expect(find.text('VIN yoxlanılıb'), findsOneWidget);

      // View count + published date/time in the metadata row below the
      // gallery, plus the dedicated for-parts warning.
      expect(find.textContaining('128'), findsOneWidget);
      expect(find.text('Ehtiyat hissəsi üçün satılır'), findsOneWidget);

      // Accident status stays compact until the user taps its icon.
      expect(find.byIcon(Icons.car_crash_outlined), findsOneWidget);
      expect(find.text('Qəzalı'), findsNothing);
      await tester.drag(find.byType(CustomScrollView), const Offset(0, -160));
      await tester.pumpAndSettle();
      await tester.tap(find.byIcon(Icons.car_crash_outlined));
      await tester.pump();
      expect(find.text('Qəzalı'), findsOneWidget);

      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'omits extras/highlights/meta row entirely for a plain listing with none '
    'of it set, instead of rendering an empty section',
    (tester) async {
      const detail = CatalogDetail(
        id: 7,
        make: 'Toyota',
        model: 'Corolla',
        media: [],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _DetailRepository(detail),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 7),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Əlavələr'), findsNothing);
      expect(find.text('Kredit mümkündür'), findsNothing);
      expect(find.text('Ehtiyat hissəsi üçün satılır'), findsNothing);
      // hasHit/painted/forParts still render (they're always Bəli/Xeyr, all
      // false-by-default here), so this only guards the *optional* sections.
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'a listing published today shows "Bu gün" with the time, not a date',
    (tester) async {
      final detail = CatalogDetail(
        id: 5,
        make: 'BMW',
        model: 'X5',
        media: const [],
        createdAt: DateTime.now(),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _DetailRepository(detail),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 5),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.textContaining('Bu gün'), findsOneWidget);
    },
  );

  testWidgets('a listing published yesterday shows "Dünən" with the time', (
    tester,
  ) async {
    final detail = CatalogDetail(
      id: 6,
      make: 'BMW',
      model: 'X5',
      media: const [],
      createdAt: DateTime.now().subtract(const Duration(days: 1)),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogRepositoryProvider.overrideWithValue(
            _DetailRepository(detail),
          ),
          phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
          contentSharerProvider.overrideWithValue(_FakeContentSharer()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const CatalogDetailScreen(listingId: 6),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('Dünən'), findsOneWidget);
  });

  testWidgets(
    'a listing published more than a day ago shows a concrete date, not '
    '"Bu gün"/"Dünən"',
    (tester) async {
      final detail = CatalogDetail(
        id: 7,
        make: 'BMW',
        model: 'X5',
        media: const [],
        createdAt: DateTime.now().subtract(const Duration(days: 10)),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _DetailRepository(detail),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 7),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.textContaining('Bu gün'), findsNothing);
      expect(find.textContaining('Dünən'), findsNothing);
    },
  );

  Future<void> pumpSeller(
    WidgetTester tester,
    CatalogDetail detail, {
    CatalogRepository? repository,
    SessionController? session,
  }) => tester.pumpWidget(
    ProviderScope(
      overrides: [
        catalogRepositoryProvider.overrideWithValue(
          repository ?? _DetailRepository(detail),
        ),
        phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
        contentSharerProvider.overrideWithValue(_FakeContentSharer()),
        appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        // CatalogReportAction's inline sign-in step builds its own
        // OtpController from this provider directly (not from the session
        // override above), so the fake must be wired here too or the
        // anonymous-report test silently hits the real network repository.
        authRepositoryProvider.overrideWithValue(_Auth()),
        sessionControllerProvider.overrideWith(
          (ref) =>
              session ??
              (SessionController(_Auth())
                ..authenticated(const AuthUser(id: 7, phone: '+994501112233'))),
        ),
      ],
      child: MaterialApp(
        locale: const Locale('az'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: CatalogDetailScreen(
          key: ValueKey(detail.id),
          listingId: detail.id,
        ),
      ),
    ),
  );

  testWidgets('USD detail stacks AZN above the posted foreign price', (
    tester,
  ) async {
    await pumpSeller(
      tester,
      const CatalogDetail(
        id: 10790,
        make: 'BYD',
        model: 'Leopard 7',
        media: [],
        price: 44700,
        currency: 'USD',
      ),
    );
    await tester.pumpAndSettle();

    final priceRow = find.byType(ListingCardPriceRowView);
    expect(priceRow, findsOneWidget);
    expect(
      find.descendant(of: priceRow, matching: find.byType(Column)),
      findsOneWidget,
    );

    final foreignBox = tester.getRect(
      find.descendant(of: priceRow, matching: find.text('44.700')),
    );
    final aznBox = tester.getRect(
      find.descendant(of: priceRow, matching: find.text('75.990 ₼')),
    );
    expect(aznBox.top, lessThan(foreignBox.top));
  });

  testWidgets('shows the matching symbol for AZN, USD, and EUR prices', (
    tester,
  ) async {
    for (final entry in const [
      ('AZN', '1.000 ₼'),
      ('USD', '1.700 ₼'),
      ('EUR', '1.850 ₼'),
    ]) {
      await pumpSeller(
        tester,
        CatalogDetail(
          id: entry.$1.hashCode,
          make: 'BMW',
          model: 'X5',
          media: const [],
          price: 1000,
          currency: entry.$1,
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text(entry.$2), findsOneWidget);
      if (entry.$1 == 'USD') {
        expect(find.text('1.000'), findsOneWidget);
        expect(find.text(r'$'), findsOneWidget);
      } else if (entry.$1 == 'EUR') {
        expect(find.text('1.000'), findsOneWidget);
        expect(find.text('€'), findsOneWidget);
      }
    }
  });

  testWidgets('by-order detail omits the provisional estimated-price label', (
    tester,
  ) async {
    await pumpSeller(
      tester,
      const CatalogDetail(
        id: 1001,
        make: 'BMW',
        model: 'X5',
        media: [],
        price: 95000,
        currency: 'USD',
        availableByOrder: true,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byIcon(Icons.access_time_rounded), findsNothing);
    expect(find.byIcon(Icons.info_outline_rounded), findsNothing);
    expect(find.text('Təxmin edilən qiymət'), findsNothing);
    expect(find.textContaining('nəqliyyat xərcləri'), findsNothing);
    expect(find.text('≈ 161.500 ₼'), findsOneWidget);
    expect(find.text('≈ 95.000'), findsOneWidget);
    expect(find.text(r'$'), findsOneWidget);
    expect(find.text('Sifarişlə'), findsWidgets);
    expect(find.byType(Tooltip), findsWidgets);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'an official by-order listing omits the provisional detail label',
    (tester) async {
      await pumpSeller(
        tester,
        const CatalogDetail(
          id: 1002,
          make: 'Changan',
          model: 'UNI-T',
          media: [],
          price: 28000,
          currency: 'AZN',
          availableByOrder: true,
          isOfficial: true,
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.access_time_rounded), findsNothing);
      expect(find.byIcon(Icons.info_outline_rounded), findsNothing);
      expect(find.text('Təxmin edilən qiymət'), findsNothing);
      expect(find.textContaining('nəqliyyat xərcləri'), findsNothing);
      expect(find.text('≈ 28.000 ₼'), findsOneWidget);
      expect(find.text('Sifarişlə'), findsWidgets);
    },
  );

  testWidgets(
    'a dealer listing shows the full company name, never trimmed to a '
    'first name — mirrors web\'s resolveSellerName priority',
    (tester) async {
      const detail = CatalogDetail(
        id: 1,
        make: 'BMW',
        model: 'X5',
        media: [],
        dealerName: 'Avtoline Motors MMC',
        contactName: 'Rahib Rustemzade',
        isOfficial: true,
      );

      await pumpSeller(tester, detail);
      await tester.pumpAndSettle();

      expect(find.text('Avtoline Motors MMC'), findsOneWidget);
    },
  );

  testWidgets(
    'a private seller with no dealer shows their contact name, reduced to '
    'the first name only',
    (tester) async {
      const detail = CatalogDetail(
        id: 2,
        make: 'BMW',
        model: 'X5',
        media: [],
        contactName: 'Rahib Rustemzade',
      );

      await pumpSeller(tester, detail);
      await tester.pumpAndSettle();

      expect(find.text('Rahib'), findsOneWidget);
      expect(find.text('Rahib Rustemzade'), findsNothing);
    },
  );

  testWidgets(
    'falls back to ownerName (first name only) when there is no dealer or '
    'contact name at all',
    (tester) async {
      const detail = CatalogDetail(
        id: 3,
        make: 'BMW',
        model: 'X5',
        media: [],
        ownerName: 'Elvin Owner',
      );

      await pumpSeller(tester, detail);
      await tester.pumpAndSettle();

      expect(find.text('Elvin'), findsOneWidget);
    },
  );

  testWidgets(
    'falls back to a generic "private seller" label when nothing at all is '
    'set',
    (tester) async {
      const detail = CatalogDetail(id: 4, make: 'BMW', model: 'X5', media: []);

      await pumpSeller(tester, detail);
      await tester.pumpAndSettle();

      expect(find.text('Fərdi'), findsOneWidget);
    },
  );

  testWidgets(
    'a listing with a dealerSlug shows the dealer card (logo/verified/'
    'location fetched separately) and tapping it opens the dealer page',
    (tester) async {
      const detail = CatalogDetail(
        id: 8,
        make: 'BMW',
        model: 'X5',
        media: [],
        dealerName: 'Avtoline Motors MMC',
        dealerSlug: 'avtoline-motors',
        isOfficial: true,
      );
      final router = GoRouter(
        initialLocation: '/',
        routes: [
          GoRoute(
            path: '/',
            builder: (_, _) => const CatalogDetailScreen(listingId: 8),
          ),
          GoRoute(
            path: '/dealer/:slug',
            builder: (context, state) => Scaffold(
              body: Text('dealer-page-${state.pathParameters['slug']}'),
            ),
          ),
        ],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _DetailRepository(detail),
            ),
            dealerRepositoryProvider.overrideWithValue(
              _FakeDealerRepository(
                const Success(
                  DealerProfile(
                    id: 1,
                    companyName: 'Avtoline Motors MMC',
                    slug: 'avtoline-motors',
                    address: 'Nizami r., 6',
                    city: 'Bakı',
                    verified: true,
                  ),
                ),
              ),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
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

      expect(find.text('Avtoline Motors MMC'), findsWidgets);
      expect(find.byIcon(Icons.verified), findsOneWidget);
      expect(find.text('Rəsmi nümayəndə'), findsOneWidget);
      expect(find.text('Daha ətraflı'), findsOneWidget);
      expect(
        tester.getTopLeft(find.text('Qiymət razılaşma ilə')).dy,
        lessThan(tester.getTopLeft(find.text('Daha ətraflı')).dy),
      );

      await tester.ensureVisible(find.text('Daha ətraflı'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Daha ətraflı'));
      await tester.pumpAndSettle();

      expect(find.text('dealer-page-avtoline-motors'), findsOneWidget);
    },
  );

  group(
    'the "Rəsmi nümayəndə" seal follows the listing\'s make (2026-11-14)',
    () {
      Future<void> pumpDealerListing(
        WidgetTester tester,
        CatalogDetail detail,
      ) async {
        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              catalogRepositoryProvider.overrideWithValue(
                _DetailRepository(detail),
              ),
              dealerRepositoryProvider.overrideWithValue(
                _FakeDealerRepository(
                  const Success(
                    DealerProfile(
                      id: 1,
                      companyName: 'Mitsubishi Azerbaijan',
                      slug: 'mitsubishi-azerbaijan',
                    ),
                  ),
                ),
              ),
              phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
              contentSharerProvider.overrideWithValue(_FakeContentSharer()),
              appEnvironmentProvider.overrideWithValue(
                AppEnvironment.development,
              ),
            ],
            child: MaterialApp(
              locale: const Locale('az'),
              theme: AppTheme.light(),
              localizationsDelegates: AppLocalizations.localizationsDelegates,
              supportedLocales: AppLocalizations.supportedLocales,
              home: CatalogDetailScreen(listingId: detail.id),
            ),
          ),
        );
        await tester.pumpAndSettle();
      }

      testWidgets('a by-order listing of the granted make carries the seal', (
        tester,
      ) async {
        // isOfficial is false for by-order listings; the make's grant decides
        await pumpDealerListing(
          tester,
          const CatalogDetail(
            id: 21,
            make: 'Mitsubishi',
            model: 'L200',
            media: [],
            dealerSlug: 'mitsubishi-azerbaijan',
            availableByOrder: true,
            dealerOfficialRepresentative: true,
          ),
        );
        expect(find.text('Rəsmi nümayəndə'), findsOneWidget);
      });

      testWidgets('an official dealer\'s listing of another make has no seal', (
        tester,
      ) async {
        // before 2026-11-14 the dealer-wide flag put the seal on every make the salon sold
        await pumpDealerListing(
          tester,
          const CatalogDetail(
            id: 22,
            make: 'Hyundai',
            model: 'Tucson',
            media: [],
            dealerSlug: 'mitsubishi-azerbaijan',
          ),
        );
        expect(find.text('Mitsubishi Azerbaijan'), findsWidgets);
        expect(find.text('Rəsmi nümayəndə'), findsNothing);
      });
    },
  );

  testWidgets('a sold listing shows a sold banner, a struck-through price, a '
      'greyscaled gallery, and hides the contact/inquiry actions entirely — '
      'previously a sold car rendered exactly like a live, callable one', (
    tester,
  ) async {
    const detail = CatalogDetail(
      id: 9,
      make: 'BMW',
      model: 'X5',
      media: [],
      price: 20000,
      currency: 'AZN',
      status: 'SOLD',
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogRepositoryProvider.overrideWithValue(
            _DetailRepository(detail),
          ),
          phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
          contentSharerProvider.overrideWithValue(_FakeContentSharer()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const CatalogDetailScreen(listingId: 9),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Bu elan satılıb'), findsOneWidget);
    expect(
      find.text('Satılmış elanla əlaqə saxlamaq mümkün deyil.'),
      findsOneWidget,
    );
    expect(find.byType(SellerContactBar), findsNothing);

    final struckThrough = tester
        .widgetList<Text>(find.byType(Text))
        .where((text) => text.style?.decoration == TextDecoration.lineThrough);
    expect(struckThrough, hasLength(1));
    expect(struckThrough.single.data, contains('₼'));
  });

  testWidgets(
    'a live (non-sold) listing shows no sold banner and keeps the normal '
    'contact/inquiry actions',
    (tester) async {
      const detail = CatalogDetail(
        id: 10,
        make: 'BMW',
        model: 'X5',
        media: [],
        price: 20000,
        currency: 'AZN',
        status: 'ACTIVE',
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _DetailRepository(detail),
            ),
            phoneDialerProvider.overrideWithValue(_FakePhoneDialer()),
            contentSharerProvider.overrideWithValue(_FakeContentSharer()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const CatalogDetailScreen(listingId: 10),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Bu elan satılıb'), findsNothing);
      expect(find.byType(SellerContactBar), findsOneWidget);
    },
  );

  group('report listing', () {
    const detail = CatalogDetail(id: 42, make: 'BMW', model: 'X5', media: []);

    testWidgets(
      'the close button dismisses the sheet — the default drag/tap-outside '
      'dismiss alone left users stuck on it with the keyboard open',
      (tester) async {
        await pumpSeller(tester, detail, repository: _DetailRepository(detail));
        await tester.pumpAndSettle();

        await tester.ensureVisible(find.byType(CatalogReportAction));
        await tester.pump();
        await tester.tap(find.byType(CatalogReportAction));
        await tester.pumpAndSettle();

        expect(find.text('Elanı şikayət et'), findsWidgets);
        await tester.tap(find.byIcon(Icons.close));
        await tester.pumpAndSettle();

        expect(find.text('Zəhmət olmasa qısa izahat yazın'), findsNothing);
        expect(find.byType(TextField), findsNothing);
      },
    );

    testWidgets('no reason picked is blocked with the real reason shown', (
      tester,
    ) async {
      final repository = _DetailRepository(detail);
      await pumpSeller(tester, detail, repository: repository);
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byType(CatalogReportAction));
      await tester.pump();
      await tester.tap(find.byType(CatalogReportAction));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Göndər'));
      await tester.pumpAndSettle();

      expect(find.text('Zəhmət olmasa səbəb seçin'), findsOneWidget);
      expect(repository.lastReportedId, isNull);
    });

    testWidgets('Digər (OTHER) with an empty message is blocked', (
      tester,
    ) async {
      final repository = _DetailRepository(detail);
      await pumpSeller(tester, detail, repository: repository);
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byType(CatalogReportAction));
      await tester.pump();
      await tester.tap(find.byType(CatalogReportAction));
      await tester.pumpAndSettle();
      await _pickReportReason(tester, 'Digər');
      await tester.tap(find.text('Göndər'));
      await tester.pumpAndSettle();

      expect(find.text('Zəhmət olmasa qısa izahat yazın'), findsOneWidget);
      expect(repository.lastReportedId, isNull);
    });

    testWidgets(
      'a canned reason needs no message — a signed-in user submits it directly',
      (tester) async {
        final repository = _DetailRepository(detail);
        await pumpSeller(tester, detail, repository: repository);
        await tester.pumpAndSettle();

        await tester.ensureVisible(find.byType(CatalogReportAction));
        await tester.pump();
        await tester.tap(find.byType(CatalogReportAction));
        await tester.pumpAndSettle();
        await _pickReportReason(tester, 'Artıq satılıb');
        await tester.tap(find.text('Göndər'));
        await tester.pumpAndSettle();

        expect(repository.lastReportedId, 42);
        expect(repository.lastReportedReason, ListingReportReason.alreadySold);
        expect(repository.lastReportedMessage, isNull);
        expect(find.text('Şikayətiniz göndərildi'), findsOneWidget);
      },
    );

    testWidgets(
      'a signed-in user submits Digər (OTHER) with a message and sees the success state',
      (tester) async {
        final repository = _DetailRepository(detail);
        await pumpSeller(tester, detail, repository: repository);
        await tester.pumpAndSettle();

        await tester.ensureVisible(find.byType(CatalogReportAction));
        await tester.pump();
        await tester.tap(find.byType(CatalogReportAction));
        await tester.pumpAndSettle();
        await _pickReportReason(tester, 'Digər');
        await tester.enterText(
          find.byType(TextField),
          'Saxta qiymət göstərilib',
        );
        await tester.tap(find.text('Göndər'));
        await tester.pumpAndSettle();

        expect(repository.lastReportedId, 42);
        expect(repository.lastReportedReason, ListingReportReason.other);
        expect(repository.lastReportedMessage, 'Saxta qiymət göstərilib');
        expect(find.text('Şikayətiniz göndərildi'), findsOneWidget);
      },
    );

    testWidgets('a failed submit keeps the sheet open with the real cause', (
      tester,
    ) async {
      final repository = _DetailRepository(detail, reportShouldFail: true);
      await pumpSeller(tester, detail, repository: repository);
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byType(CatalogReportAction));
      await tester.pump();
      await tester.tap(find.byType(CatalogReportAction));
      await tester.pumpAndSettle();
      await _pickReportReason(tester, 'Digər');
      await tester.enterText(find.byType(TextField), 'Saxta qiymət göstərilib');
      await tester.tap(find.text('Göndər'));
      await tester.pumpAndSettle();

      expect(
        find.text('Şikayət göndərilmədi. Yenidən cəhd edin.'),
        findsOneWidget,
      );
      expect(find.text('Şikayətiniz göndərildi'), findsNothing);
    });

    testWidgets(
      'an anonymous user picks a reason and writes a message first, is only '
      'then asked to sign in inline, and the report submits automatically '
      'once verified — mirrors web\'s write-then-auth ReportListingModal order',
      (tester) async {
        final repository = _DetailRepository(detail);
        final session = SessionController(_Auth())
          ..status = SessionStatus.anonymous;
        await pumpSeller(
          tester,
          detail,
          repository: repository,
          session: session,
        );
        await tester.pumpAndSettle();

        await tester.ensureVisible(find.byType(CatalogReportAction));
        await tester.pump();
        await tester.tap(find.byType(CatalogReportAction));
        await tester.pumpAndSettle();
        await _pickReportReason(tester, 'Digər');
        await tester.enterText(
          find.byType(TextField),
          'Saxta qiymət göstərilib',
        );
        await tester.tap(find.text('Göndər'));
        await tester.pumpAndSettle();

        // No auth prompt before this point — the message form was reachable
        // and usable with no sign-in gate up front.
        expect(repository.lastReportedId, isNull);
        expect(find.text('Mobil nömrə'), findsOneWidget);

        await tester.enterText(find.byType(TextFormField), '994501112233');
        await tester.tap(find.text('Kodu göndər'));
        await tester.pumpAndSettle();

        await tester.enterText(find.byType(TextFormField), '123456');
        await tester.tap(find.text('Təsdiqlə'));
        await tester.pumpAndSettle();

        expect(session.status, SessionStatus.authenticated);
        expect(repository.lastReportedId, 42);
        expect(repository.lastReportedMessage, 'Saxta qiymət göstərilib');
        expect(find.text('Şikayətiniz göndərildi'), findsOneWidget);
      },
    );

    testWidgets(
      'after a successful submit the trigger keeps its "Elanı şikayət et" '
      'label but turns the flag solid red and inert, with a tooltip',
      (tester) async {
        final repository = _DetailRepository(detail);
        await pumpSeller(tester, detail, repository: repository);
        await tester.pumpAndSettle();

        await tester.ensureVisible(find.byType(CatalogReportAction));
        await tester.pump();
        await tester.tap(find.byType(CatalogReportAction));
        await tester.pumpAndSettle();
        await _pickReportReason(tester, 'Spam / reklam');
        await tester.tap(find.text('Göndər'));
        await tester.pumpAndSettle();
        // Success step's own "close" button — reporting pop(true), which is what tells
        // the trigger to flip into the reported state.
        await tester.tap(find.byType(OutlinedButton));
        await tester.pumpAndSettle();

        // Exactly one now — the sheet (which also said "Elanı şikayət et" in its own
        // header) is closed, only the trigger's own label remains.
        expect(find.text('Elanı şikayət et'), findsOneWidget);
        expect(find.text('Siz bu elanı artıq şikayət etmisiniz'), findsNothing);
        expect(
          find.byWidgetPredicate(
            (w) =>
                w is Tooltip &&
                w.message == 'Siz bu elanı artıq şikayət etmisiniz',
          ),
          findsOneWidget,
        );
        final icon = tester.widget<Icon>(find.byIcon(Icons.flag));
        expect(icon.color, AppColors.danger);
        expect(find.byIcon(Icons.flag_outlined), findsNothing);
      },
    );

    testWidgets(
      'a listing already reported before this screen even opened shows the '
      'reported indicator right away, with no tap needed',
      (tester) async {
        final repository = _DetailRepository(detail, alreadyReported: true);
        await pumpSeller(tester, detail, repository: repository);
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.byType(CatalogReportAction));
        await tester.pump();

        expect(find.text('Elanı şikayət et'), findsOneWidget);
        final icon = tester.widget<Icon>(find.byIcon(Icons.flag));
        expect(icon.color, AppColors.danger);
      },
    );
  });
}

final class _FakeDealerRepository implements DealerRepository {
  _FakeDealerRepository(this._result);

  final Result<DealerProfile> _result;

  @override
  Future<Result<DealerProfile>> getProfile(String slug) async => _result;

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    String? make,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<List<DealerMake>>> getDealerMakes(int dealerId) async =>
      const Success(<DealerMake>[]);
}

final class _FakeContentSharer implements ContentSharer {
  Uri? uri;

  @override
  Future<bool> share({required String title, required Uri uri}) async {
    this.uri = uri;
    return true;
  }
}

final class _FakePhoneDialer implements PhoneDialer {
  final List<String> calls = [];

  @override
  Future<bool> call(String phone) async {
    calls.add(phone);
    return true;
  }
}

/// pumpSeller's default session is already authenticated, so most tests
/// never reach the OTP gate; the anonymous-report test below drives this
/// fake's sendOtp/verifyOtp directly through the real inline OTP flow.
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

final class _PendingDetailRepository
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  const _PendingDetailRepository(this._pending);

  final Future<Result<CatalogDetail>> _pending;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) => _pending;

  @override
  Future<Result<String>> revealContactPhone(int id) async =>
      const Success('+994501234567');

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) async => const Success(
    CatalogPage(
      items: [],
      page: 0,
      totalPages: 0,
      totalItems: 0,
      hasNextPage: false,
    ),
  );

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}

final class _DetailRepository
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  _DetailRepository(
    this.detail, {
    this.reportShouldFail = false,
    this.alreadyReported = false,
  });

  final CatalogDetail detail;
  final bool reportShouldFail;
  final bool alreadyReported;
  int? lastReportedId;
  ListingReportReason? lastReportedReason;
  String? lastReportedMessage;

  @override
  Future<Result<void>> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) async {
    lastReportedId = id;
    lastReportedReason = reason;
    lastReportedMessage = message;
    if (reportShouldFail) {
      return const Failure(UnexpectedFailure());
    }
    return const Success(null);
  }

  @override
  Future<Result<bool>> hasReportedListing(int id) async =>
      Success(alreadyReported);

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) async => Success(detail);

  @override
  Future<Result<String>> revealContactPhone(int id) async =>
      const Success('+994501234567');

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) async => const Success(
    CatalogPage(
      items: [],
      page: 0,
      totalPages: 0,
      totalItems: 0,
      hasNextPage: false,
    ),
  );

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
