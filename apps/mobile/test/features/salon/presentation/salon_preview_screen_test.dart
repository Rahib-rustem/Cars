import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_controller.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_preview_screen.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_providers.dart';

void main() {
  DealerSalon salon({
    SalonStatus status = SalonStatus.active,
    bool verified = true,
    bool canActivate = false,
  }) => DealerSalon(
    dealerId: 169,
    status: status,
    profileChangeStatus: SalonProfileChangeStatus.none,
    verified: verified,
    tier: SalonTier.tier2,
    businessType: BusinessType.showroom,
    published: const SalonProfile(
      companyName: 'Berlin Avto Test',
      tagline: 'Avtomobil lizinqi',
      description: 'Etibarlı avtosalon.',
      logoUrl: 'https://cdn/logo.png',
      coverPhotoUrls: ['https://cdn/cover1.jpg'],
      addresses: ['Bakı, Nərimanov'],
      city: 'Bakı',
      phone: '+994123612964',
      workingHours: '09:00 - 18:00',
      offersFinancing: true,
    ),
    canActivate: canActivate,
    canDeactivate: !canActivate,
    canSubmit: true,
    canEdit: true,
  );

  Future<void> pump(
    WidgetTester tester, {
    required DealerSalon response,
  }) async {
    tester.view.physicalSize = const Size(400, 2200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final controller = SalonController(_FakeRepository(response: response));
    await controller.load();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [salonControllerProvider.overrideWith((ref) => controller)],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const SalonPreviewScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'an ACTIVE, verified salon shows the live banner, company name, and verified badge',
    (tester) async {
      await pump(tester, response: salon());

      expect(find.text('Berlin Avto Test'), findsOneWidget);
      expect(find.text('Avtomobil lizinqi'), findsOneWidget);
      expect(
        find.text('Bu profil hazırda ictimai kataloqda görünür.'),
        findsOneWidget,
      );
      expect(find.byIcon(Icons.verified), findsOneWidget);
      expect(find.text('Kredit'), findsOneWidget);
    },
  );

  testWidgets(
    'a READY (not-yet-active) salon shows its status instead of the live banner, plus an Activate action',
    (tester) async {
      await pump(
        tester,
        response: salon(
          status: SalonStatus.ready,
          verified: false,
          canActivate: true,
        ),
      );

      expect(find.text('Aktivləşdirməyə hazırdır'), findsOneWidget);
      expect(find.byIcon(Icons.verified), findsNothing);
      expect(find.widgetWithText(TextButton, 'Aktivləşdir'), findsOneWidget);
    },
  );

  testWidgets(
    'multiple cover photos show page indicator dots and auto-advance to '
    'the next photo — a buyer should see them all without swiping',
    (tester) async {
      final withThreeCovers = salon();
      final multiCover = DealerSalon(
        dealerId: withThreeCovers.dealerId,
        status: withThreeCovers.status,
        profileChangeStatus: withThreeCovers.profileChangeStatus,
        verified: withThreeCovers.verified,
        tier: withThreeCovers.tier,
        businessType: withThreeCovers.businessType,
        published: const SalonProfile(
          companyName: 'Berlin Avto Test',
          coverPhotoUrls: [
            'https://cdn/cover1.jpg',
            'https://cdn/cover2.jpg',
            'https://cdn/cover3.jpg',
          ],
        ),
        canActivate: withThreeCovers.canActivate,
        canDeactivate: withThreeCovers.canDeactivate,
        canSubmit: withThreeCovers.canSubmit,
        canEdit: withThreeCovers.canEdit,
      );

      await pump(tester, response: multiCover);

      final pageView = tester.widget<PageView>(find.byType(PageView));
      final initialPage = pageView.controller!.page;

      await tester.pump(const Duration(seconds: 4));
      await tester.pump(const Duration(milliseconds: 400));

      final advancedPage = tester
          .widget<PageView>(find.byType(PageView))
          .controller!
          .page;
      expect(
        advancedPage,
        isNot(initialPage),
        reason: 'the gallery should have auto-advanced to the next photo',
      );
    },
  );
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
