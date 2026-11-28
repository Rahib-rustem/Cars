import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_picker.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_screen.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy_repository.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

void main() {
  for (final width in [320.0, 390.0]) {
    testWidgets(
      'color reveal stops at market heading instead of skipping to media at $width',
      (tester) async {
        tester.view.physicalSize = Size(width, 740);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final container = ProviderContainer(
          overrides: [
            listingCatalogRepositoryProvider.overrideWithValue(
              const _Catalog(marketTest: true),
            ),
            listingDraftStoreProvider.overrideWithValue(_Drafts()),
            listingRepositoryProvider.overrideWithValue(_Repo()),
            authRepositoryProvider.overrideWithValue(_FakeAuth()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
            listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
          ],
        );
        addTearDown(container.dispose);
        await tester.pumpWidget(_app(container, const ListingFormScreen()));
        await tester.pumpAndSettle();
        final c = container.read(
          listingFormControllerProvider((
            ownerId: anonymousListingOwnerId,
            listingId: null,
          )),
        );
        await c.selectYear(2023);
        await tester.pumpAndSettle();
        await c.selectColor(
          const ListingCatalogOption(id: 'black', name: 'Qara'),
        );
        await tester.pumpAndSettle();
        await tester.pump(const Duration(milliseconds: 650));
        await tester.pumpAndSettle();
        final heading = tester.getRect(find.text('Bazar').first);
        final appbar = tester.getRect(find.byType(AppBar));
        expect(heading.top, greaterThanOrEqualTo(appbar.bottom));
        expect(heading.bottom, lessThan(740));
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'model reveal scrolls into view and repeats after make change at $width',
      (tester) async {
        tester.view.physicalSize = Size(width, 740);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final container = ProviderContainer(
          overrides: [
            listingCatalogRepositoryProvider.overrideWithValue(
              const _Catalog(scrollTest: true),
            ),
            listingDraftStoreProvider.overrideWithValue(_Drafts()),
            listingRepositoryProvider.overrideWithValue(_Repo()),
            authRepositoryProvider.overrideWithValue(_FakeAuth()),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
            listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
          ],
        );
        addTearDown(container.dispose);
        await tester.pumpWidget(_app(container, const ListingFormScreen()));
        await tester.pumpAndSettle();
        final activeController = container.read(
          listingFormControllerProvider((
            ownerId: anonymousListingOwnerId,
            listingId: null,
          )),
        );
        activeController.revealAllModels();
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 650));
        await tester.pumpAndSettle();
        final scroll = tester
            .widget<ListView>(find.byType(ListView).first)
            .controller!;
        expect(scroll.offset, greaterThan(0));
        final modelRect = tester.getRect(find.text('Model 0'));
        expect(modelRect.top, greaterThan(50));
        expect(modelRect.bottom, lessThan(740));
        expect(tester.takeException(), isNull);
        final c = container.read(
          listingFormControllerProvider((
            ownerId: anonymousListingOwnerId,
            listingId: null,
          )),
        );
        await c.selectMake(null);
        await tester.pumpAndSettle();
        await c.selectMake(const ListingCatalogOption(id: 'bmw', name: 'BMW'));
        c.revealAllModels();
        await tester.pumpAndSettle();
        await tester.pump(const Duration(milliseconds: 650));
        await tester.pumpAndSettle();
        expect(tester.getRect(find.text('Model 0')).bottom, lessThan(740));
        expect(scroll.offset, greaterThan(0));
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets(
    'an anonymous user can open the create-listing form without signing in first',
    (tester) async {
      final container = ProviderContainer(
        overrides: [
          listingCatalogRepositoryProvider.overrideWithValue(const _Catalog()),
          listingDraftStoreProvider.overrideWithValue(_Drafts()),
          listingRepositoryProvider.overrideWithValue(_Repo()),
          authRepositoryProvider.overrideWithValue(_FakeAuth()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
        ],
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(_app(container, const ListingFormScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Marka'), findsOneWidget);
      expect(
        find.text('Elan yerləşdirmək üçün hesabınıza daxil olun.'),
        findsNothing,
      );
    },
  );

  testWidgets(
    'info popover opens beside its icon and dismisses on outside tap',
    (tester) async {
      final container = ProviderContainer(
        overrides: [
          listingCatalogRepositoryProvider.overrideWithValue(const _Catalog()),
          listingDraftStoreProvider.overrideWithValue(_Drafts()),
          listingRepositoryProvider.overrideWithValue(_Repo()),
          authRepositoryProvider.overrideWithValue(_FakeAuth()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
        ],
      );
      addTearDown(container.dispose);
      await tester.pumpWidget(_app(container, const ListingFormScreen()));
      await tester.pumpAndSettle();
      expect(find.text('Elan yerləşdirmək pulsuzdur'), findsOneWidget);
      expect(find.textContaining('Limitlər:'), findsNothing);
      await tester.tap(find.byTooltip('Elan yerləşdirmə haqqında'));
      await tester.pumpAndSettle();
      expect(find.byType(AlertDialog), findsNothing);
      final iconRect = tester.getRect(
        find.byTooltip('Elan yerləşdirmə haqqında'),
      );
      final infoRect = tester.getRect(
        find.byKey(const ValueKey('listing-info-popover')),
      );
      expect(infoRect.top, greaterThanOrEqualTo(iconRect.bottom));
      expect(infoRect.top - iconRect.bottom, lessThan(32));
      expect(infoRect.right, lessThanOrEqualTo(iconRect.right));
      expect(find.textContaining('gündə 10'), findsOneWidget);
      await tester.tapAt(const Offset(10, 500));
      await tester.pumpAndSettle();
      expect(find.byType(AlertDialog), findsNothing);
      expect(find.textContaining('Limitlər:'), findsNothing);
    },
  );

  // LISTING-MOB-007 / FLOW §9 #16: a dealer's form loads the salon for its locked
  // contact, and the ⓘ note names the salon quotas (FLOW §9 #5), not 5/10/5 alone.
  testWidgets('a dealer: the salon is loaded and the info note shows the salon limits', (
    tester,
  ) async {
    final salon = _Salon();
    final container = ProviderContainer(
      overrides: [
        listingCatalogRepositoryProvider.overrideWithValue(const _Catalog()),
        listingDraftStoreProvider.overrideWithValue(_Drafts()),
        listingRepositoryProvider.overrideWithValue(_Repo()),
        authRepositoryProvider.overrideWithValue(
          const _FakeAuth(user: AuthUser(id: 7, phone: '+994500000101', role: 'DEALER')),
        ),
        salonRepositoryProvider.overrideWithValue(salon),
        listingPolicyRepositoryProvider.overrideWithValue(const _Policy()),
        appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
      ],
    );
    addTearDown(container.dispose);
    await container.read(sessionControllerProvider).restore();
    await tester.pumpWidget(_app(container, const ListingFormScreen()));
    await tester.pumpAndSettle();
    expect(salon.calls, 1);

    await tester.tap(find.byTooltip('Elan yerləşdirmə haqqında'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Aktiv salon: saatda 50, gündə 200'), findsOneWidget);
    expect(find.text('Limitlər: saatda 5, gündə 10 yeni elan; eyni anda ən çox 5 gözləmədə.'), findsNothing);
  });

  testWidgets('editing an existing listing still requires signing in first', (
    tester,
  ) async {
    final container = ProviderContainer(
      overrides: [
        listingCatalogRepositoryProvider.overrideWithValue(const _Catalog()),
        listingDraftStoreProvider.overrideWithValue(_Drafts()),
        authRepositoryProvider.overrideWithValue(_FakeAuth()),
      ],
    );
    addTearDown(container.dispose);

    await tester.pumpWidget(
      _app(container, const ListingFormScreen(listingId: 7)),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('Elan yerləşdirmək üçün hesabınıza daxil olun.'),
      findsOneWidget,
    );
  });

  testWidgets(
    'anonymous user fills the form, logs in via inline OTP at submit, and the listing is published',
    (tester) async {
      // A real phone width, not the default oversized test surface — this
      // is what actually catches an overflow/layout bug that only shows
      // up at a narrow width (the default test viewport is much wider
      // than any phone, so it can hide a real-device-only crash).
      tester.view.physicalSize = const Size(390, 2400);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final repo = _Repo();
      final drafts = _Drafts();
      final container = ProviderContainer(
        overrides: [
          listingCatalogRepositoryProvider.overrideWithValue(const _Catalog()),
          listingDraftStoreProvider.overrideWithValue(drafts),
          listingRepositoryProvider.overrideWithValue(repo),
          listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
          listingMediaCoordinatorProvider.overrideWith((ref, scope) {
            final coordinator = ListingMediaCoordinator(
              ownerId: scope.ownerId,
              form: ref.read(listingFormControllerProvider(scope)),
              uploads: ListingMediaController(_Uploader()),
              picker: _Picker(_assets),
              files: _Files(),
              isAnonymous: scope.ownerId == anonymousListingOwnerId,
              listingId: scope.listingId,
            );
            coordinator.initialize();
            return coordinator;
          }),
          listingSubmitControllerProvider.overrideWith(
            (ref, scope) => ListingSubmitController(
              ownerId: scope.ownerId,
              repository: repo,
              drafts: drafts,
              files: _Files(),
            ),
          ),
          authRepositoryProvider.overrideWithValue(_FakeAuth()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(_app(container, const ListingFormScreen()));
      await tester.pumpAndSettle();

      // ── Vehicle section — make, model, fuel type, transmission, and
      // color all have exactly one option in this fake catalog, so they
      // fill themselves in; only year (many options) needs a manual pick
      // from its searchable grid.
      await _enterText(tester, find.byType(TextField), '2024');
      await tester.pumpAndSettle();
      await _tap(tester, find.text('2024').last);

      // ── Appearance/market/equipment/condition all resolve on their own
      // (single-option color auto-selects; market, equipment and the
      // condition disclosure are all optional and untouched here) — next
      // stop is media, which now comes before price/location, matching
      // web's card order.
      // ── Media section — stage 3 fake images directly, bypassing the
      // native gallery picker UI the same way tapping the gallery
      // button would (it calls the exact same coordinator method).
      await _tap(tester, find.text('Qalereyadan seç'));
      // A guest's photos upload for real the instant they're picked, same
      // as a signed-in author's (see ListingMediaCoordinator) — the
      // "upload all" action is only ever a retry for something still
      // pending, so once every picked photo has already landed as
      // uploaded it renders disabled rather than hidden outright.
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Hamısını yüklə'),
            )
            .onPressed,
        isNull,
        reason: 'every picked photo already finished uploading for real',
      );

      // ── Commercial section (price/location), revealed once media is
      // ready ── Zero mileage — condition derives to "new" on its own,
      // same as web; there's no picker to tap anymore.
      await _enterText(
        tester,
        find.byKey(const Key('listingPriceField')),
        '25000',
      );
      await _enterText(
        tester,
        find.byKey(const Key('listingMileageField')),
        '0',
      );
      await tester.pumpAndSettle();

      // ── Description — its own card, optional ──
      await _enterText(
        tester,
        find.byKey(const Key('listingDescriptionField')),
        'Yaxşı vəziyyətdə.',
      );
      await tester.pumpAndSettle();

      // ── Contact section — just name and phone now (color moved out) ──
      await _enterText(
        tester,
        find.byKey(const Key('listingContactNameField')),
        'Rahib',
      );
      await _enterText(
        tester,
        find.byKey(const Key('listingContactPhoneField')),
        '+994501112233',
      );
      await tester.pumpAndSettle();

      // ── Review section: the terms/rules disclosure and submit button
      // must both actually be reachable and visible at a real phone
      // width, not just present somewhere off-screen ──
      await _scrollTo(tester, find.textContaining('razılaşmış olursunuz'));
      expect(find.textContaining('razılaşmış olursunuz'), findsOneWidget);
      expect(tester.takeException(), isNull);

      // Not pumpAndSettle: the submit button shows an indefinite spinner
      // while it awaits the OTP sheet's result, which never settles.
      await _scrollTo(tester, find.text('Elanı göndər'));
      expect(find.text('Elanı göndər'), findsOneWidget);
      await tester.tap(find.text('Elanı göndər'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('Mobil nömrənizi daxil edin'), findsOneWidget);

      // Still not pumpAndSettle for the same reason: the review step's
      // submit spinner keeps animating behind the sheet for as long as
      // it's open.
      await tester.enterText(find.byType(TextFormField).first, '+994501112233');
      await tester.tap(find.text('Kodu göndər'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      await tester.enterText(find.byType(TextFormField).first, '123456');
      await tester.tap(find.text('Təsdiqlə'));
      await tester.pump();
      // The sheet pops once authenticated, ending the review step's
      // spinner too, so settlement is expected from here on.
      await tester.pumpAndSettle();

      expect(
        container.read(sessionControllerProvider).status,
        SessionStatus.authenticated,
        reason: 'logging in mid-flow must not lose the filled-in form',
      );
      expect(repo.lastRequest, isNotNull);
      expect(repo.lastRequest!.make, 'BMW');
    },
  );

  testWidgets(
    'tapping an answered fuel type to clear it freezes the auto-select '
    'cascade — transmission (its own single option) does not silently '
    'refill itself until the user taps fuel type again, exactly like '
    'tapping any other answered field to change one\'s mind',
    (tester) async {
      tester.view.physicalSize = const Size(390, 900);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final container = ProviderContainer(
        overrides: [
          listingCatalogRepositoryProvider.overrideWithValue(
            const _Catalog(marketTest: true),
          ),
          listingDraftStoreProvider.overrideWithValue(_Drafts()),
          listingRepositoryProvider.overrideWithValue(_Repo()),
          authRepositoryProvider.overrideWithValue(_FakeAuth()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
        ],
      );
      addTearDown(container.dispose);
      await tester.pumpWidget(_app(container, const ListingFormScreen()));
      await tester.pumpAndSettle();
      final c = container.read(
        listingFormControllerProvider((
          ownerId: anonymousListingOwnerId,
          listingId: null,
        )),
      );

      await c.selectYear(2023);
      await tester.pumpAndSettle();

      // Fuel type ('Benzin') and transmission ('Avtomat') both have
      // exactly one option in this catalog, so both auto-fill on their
      // own once the year unlocks them.
      expect(c.draft.vehicle.fuelTypeId, 'petrol');
      expect(c.draft.vehicle.transmissionId, 'auto');
      expect(find.text('Benzin'), findsOneWidget);
      expect(find.text('Avtomat'), findsOneWidget);

      // The user taps the answered fuel-type chip to clear it — the same
      // gesture as clearing any other already-answered field.
      await _tap(tester, find.text('Benzin'));

      expect(c.cascadePaused, isTrue);
      expect(c.draft.vehicle.fuelTypeId, isNull);
      expect(c.draft.vehicle.transmissionId, isNull);

      // Even past the auto-select delay, the sole fuel type and sole
      // transmission must stay unanswered while paused — this is exactly
      // the bug reported live: a single-option field silently refilling
      // itself (and everything chained after it) the instant the user
      // clears something, undoing the very thing they just asked to undo.
      await tester.pump(const Duration(milliseconds: 50));
      await tester.pumpAndSettle();
      expect(c.draft.vehicle.fuelTypeId, isNull);
      expect(c.draft.vehicle.transmissionId, isNull);
      expect(find.text('Benzin'), findsOneWidget);

      // The user taps it again — a fresh pick — which must resume normal
      // flow: fuel type answers itself, and transmission auto-fills right
      // behind it again, same as the very first time.
      await _tap(tester, find.text('Benzin'));

      expect(c.cascadePaused, isFalse);
      expect(c.draft.vehicle.fuelTypeId, 'petrol');
      expect(c.draft.vehicle.transmissionId, 'auto');
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'clearing an already-picked color does not trigger a programmatic '
    'scroll — only picking a *new* answer ever does',
    (tester) async {
      tester.view.physicalSize = const Size(390, 740);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final container = ProviderContainer(
        overrides: [
          listingCatalogRepositoryProvider.overrideWithValue(
            const _Catalog(marketTest: true),
          ),
          listingDraftStoreProvider.overrideWithValue(_Drafts()),
          listingRepositoryProvider.overrideWithValue(_Repo()),
          authRepositoryProvider.overrideWithValue(_FakeAuth()),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          listingFormControllerProvider.overrideWith(_instantAutoSelectForm),
        ],
      );
      addTearDown(container.dispose);
      await tester.pumpWidget(_app(container, const ListingFormScreen()));
      await tester.pumpAndSettle();
      final c = container.read(
        listingFormControllerProvider((
          ownerId: anonymousListingOwnerId,
          listingId: null,
        )),
      );

      await c.selectYear(2023);
      await tester.pumpAndSettle();
      await tester.pump(const Duration(milliseconds: 650));
      await tester.pumpAndSettle();

      await _tap(tester, find.text('Qara'));
      await tester.pump(const Duration(milliseconds: 650));
      await tester.pumpAndSettle();

      final scroll = tester
          .widget<ListView>(find.byType(ListView).first)
          .controller!;
      final offsetAfterPick = scroll.offset;

      // Clear it — exactly what tapping the collapsed chip's onClear does
      // (see listing_appearance_section.dart), called directly here so the
      // scroll-position comparison isn't contaminated by the scrolling
      // dragUntilVisible itself would need to do to re-find a chip that
      // may have scrolled off-screen after the pick's own reveal.
      await c.selectColor(null);
      await tester.pumpAndSettle();
      await tester.pump(const Duration(milliseconds: 650));
      await tester.pumpAndSettle();

      expect(c.cascadePaused, isTrue);
      expect(c.draft.contact.colorId, isNull);
      // Not an exact-offset match: clearing color also hides every section
      // gated on it (market, extras, media, price, description, contact,
      // review), so the page's total scrollable height genuinely shrinks —
      // Flutter then clamps the scroll position down to whatever still
      // fits, on its own, with no explicit scroll call involved. That's a
      // real, separate visual jump (confirmed here: offset went from
      // 595.2 all the way to 0 once nothing below the fold was left to
      // scroll to), but it's physics-driven clamping, not the reveal-scroll
      // regression this pause mechanism targets — so the assertion that
      // actually matters is direction: clearing must never scroll the page
      // *further forward*, i.e. never past where the pick had already
      // settled, the way answering a brand-new step legitimately does.
      expect(
        scroll.offset,
        lessThanOrEqualTo(offsetAfterPick),
        reason:
            'clearing an answer must never scroll further into the page, '
            'as if a new step had just been answered — it may only ever '
            'settle at or before where the pick left it',
      );
      expect(tester.takeException(), isNull);
    },
  );
}

// The page is one continuous scroll (ListView), so content far from the
// current scroll position isn't mounted yet (or got unmounted after
// scrolling past it) — dragUntilVisible finds it either way, unlike
// ensureVisible, which needs the target already mounted.
Future<void> _scrollTo(WidgetTester tester, Finder finder) async {
  await tester.dragUntilVisible(
    finder,
    find.byType(Scrollable).first,
    const Offset(0, -200),
  );
  await tester.pumpAndSettle();
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await _scrollTo(tester, finder);
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

Future<void> _enterText(WidgetTester tester, Finder finder, String text) async {
  await _scrollTo(tester, finder);
  await tester.enterText(finder, text);
}

// Mirrors listingFormControllerProvider's factory but with no auto-select
// delay, so single-option fields fill in within a normal pumpAndSettle
// instead of waiting out the real (deliberately perceptible) production
// delay.
ListingFormController _instantAutoSelectForm(Ref ref, ListingFormScope scope) {
  final anonymous = scope.ownerId == anonymousListingOwnerId;
  return ListingFormController(
    ownerId: scope.ownerId,
    catalog: ref.watch(listingCatalogRepositoryProvider),
    drafts: ref.watch(listingDraftStoreProvider),
    listings: ref.watch(listingRepositoryProvider),
    policyRepository: anonymous
        ? null
        : ref.watch(listingPolicyRepositoryProvider),
    listingId: scope.listingId,
    autoSelectDelay: Duration.zero,
  )..initialize();
}

Widget _app(ProviderContainer container, Widget child) =>
    UncontrolledProviderScope(
      container: container,
      child: MaterialApp(
        locale: const Locale('az'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: child,
      ),
    );

const _assets = [
  ListingMediaAsset(
    localId: '1',
    path: '/tmp/1.jpg',
    filename: '1.jpg',
    contentType: 'image/jpeg',
    sizeBytes: 1024,
    type: ListingMediaType.image,
  ),
  ListingMediaAsset(
    localId: '2',
    path: '/tmp/2.jpg',
    filename: '2.jpg',
    contentType: 'image/jpeg',
    sizeBytes: 1024,
    type: ListingMediaType.image,
  ),
  ListingMediaAsset(
    localId: '3',
    path: '/tmp/3.jpg',
    filename: '3.jpg',
    contentType: 'image/jpeg',
    sizeBytes: 1024,
    type: ListingMediaType.image,
  ),
];

final class _Catalog implements ListingCatalogRepository {
  const _Catalog({this.scrollTest = false, this.marketTest = false});
  final bool marketTest;
  final bool scrollTest;

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async => Success(
    marketTest
        ? const [
            ListingCatalogOption(id: 'black', name: 'Qara'),
            ListingCatalogOption(id: 'white', name: 'Ağ'),
          ]
        : const [ListingCatalogOption(id: 'black', name: 'Qara')],
  );
  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() async => Success(
    marketTest
        ? const [
            ListingCatalogOption(id: 'eu', name: 'Avropa'),
            ListingCatalogOption(id: 'us', name: 'Amerika'),
          ]
        : const [],
  );

  @override
  Future<Result<List<ListingCatalogOption>>> getExtras() async =>
      const Success([]);
  @override
  Future<Result<List<int>>> getEngineVolumes() async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getCities({
    String? search,
  }) async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search}) async =>
      const Success([ListingCatalogOption(id: 'bmw', name: 'BMW')]);

  @override
  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped() async {
    final result = await getMakes();
    return switch (result) {
      Success(value: final loaded) => Success((
        popular: loaded,
        other: const <ListingCatalogOption>[],
      )),
      Failure(failure: final f) => Failure(f),
    };
  }

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      Success(
        scrollTest
            ? [
                for (var i = 0; i < 60; i++)
                  ListingCatalogOption(id: 'm$i', name: 'Model $i'),
              ]
            : const [ListingCatalogOption(id: 'x5', name: 'X5')],
      );

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(
    ListingVehicleProfile(
      fuelTypes: [ListingCatalogOption(id: 'petrol', name: 'Benzin')],
      transmissions: [ListingCatalogOption(id: 'auto', name: 'Avtomat')],
      // Single option, so it auto-fills like every other single-option
      // field in this fake — its own engine size/horsepower data means
      // the now-required free-entry fields are answered too, instead of
      // leaving canContinueVehicleStep permanently false in these tests.
      modifications: [
        ListingCatalogOption(
          id: 'mod',
          name: '2.0',
          engineCapacityLiters: 2.0,
          powerHp: 150,
        ),
      ],
    ),
  );
}

final class _Drafts implements ListingDraftStore {
  ListingDraft? value;

  @override
  Future<void> clear(int ownerId, {int? listingId}) async => value = null;

  @override
  Future<void> clearAllForOwner(int ownerId) async => value = null;

  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async => value;

  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) async =>
      value = draft;
}

final class _Files implements ListingMediaFileStore {
  @override
  Future<void> clear(int ownerId, {int? listingId}) async {}

  @override
  Future<void> delete(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  }) async {}

  @override
  Future<ListingMediaAsset> persist(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  }) async => asset;
}

final class _Picker implements ListingMediaPicker {
  _Picker(this._values);
  final List<ListingMediaAsset> _values;

  @override
  Future<List<ListingMediaAsset>> pickGalleryImages() async => _values;

  @override
  Future<ListingMediaAsset?> pickVideo() async => null;

  @override
  Future<ListingMediaAsset?> recordVideo() async => null;

  @override
  Future<ListingMediaAsset?> takePhoto() async => null;
}

final class _Uploader implements ListingMediaUploader {
  @override
  Future<void> discard(String publicUrl) async {}

  @override
  Future<bool> isStored(String publicUrl) async => true;

  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async =>
      UploadedListingMedia(publicUrl: 'https://media/${asset.localId}.jpg');
}

final class _Repo implements ListingRepository {
  CreateCarRequest? lastRequest;

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<ManagedListingPage>> mine({
    int page = 0,
    int size = 20,
  }) async => const Success(
    ManagedListingPage(items: [], page: 0, totalItems: 0, hasNextPage: false),
  );

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) async {
    lastRequest = request;
    return Success(CarResponse(id: 1));
  }

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async =>
      const Success(ListingPriceAssessment(available: false, outlier: false));
}

final class _FakeAuth implements AuthRepository {
  const _FakeAuth({this.user});

  final AuthUser? user;

  @override
  Future<Result<AuthUser?>> restoreSession() async => Success(user);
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
      const Success(AuthUser(id: 1, phone: '+994501112233'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 1, phone: '+994501112233'));
}

final class _Salon implements SalonRepository {
  int calls = 0;

  @override
  Future<Result<DealerSalon>> getSalon() async {
    calls++;
    return const Success(DealerSalon(
      dealerId: 1,
      status: SalonStatus.active,
      profileChangeStatus: SalonProfileChangeStatus.none,
      verified: false,
      tier: SalonTier.tier1,
      published: SalonProfile(companyName: 'Avtoline Test Motors', phone: '+994500000101'),
      canActivate: false,
      canDeactivate: true,
      canSubmit: false,
      canEdit: true,
    ));
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError();
}

final class _Policy implements ListingPolicyRepository {
  const _Policy();

  @override
  Future<Result<ListingPolicy>> getPolicy() async => const Success(ListingPolicy.personal);
}
