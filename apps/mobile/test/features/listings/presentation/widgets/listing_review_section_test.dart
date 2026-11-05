import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_review_section.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

void main() {
  Widget app(Widget child) => MaterialApp(
    locale: const Locale('az'),
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(body: child),
  );

  const draft = ListingDraft(
    makeName: 'Mercedes-Benz',
    modelName: 'GLE 450 4MATIC',
    year: 2025,
    commercial: ListingCommercialDetails(price: '125000'),
  );

  ListingSubmitController submitController() => ListingSubmitController(
    ownerId: 42,
    repository: const _Repository(),
    drafts: const _Drafts(),
    files: const _Files(),
  );

  testWidgets('renders the draft summary and submit action at 320px', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      app(
        ListingReviewSection(
          draft: draft,
          submit: submitController(),
          onSuccess: () {},
          onSubmit: () async => null,
        ),
      ),
    );

    expect(find.text('ELANI YOXLAYIN'), findsOneWidget);
    expect(find.text('Elanı göndər'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('tapping submit runs onSubmit and reports success', (
    tester,
  ) async {
    var submitted = false;
    var succeeded = false;
    await tester.pumpWidget(
      app(
        ListingReviewSection(
          draft: draft,
          submit: submitController(),
          onSuccess: () => succeeded = true,
          onSubmit: () async {
            submitted = true;
            return null;
          },
        ),
      ),
    );

    await tester.tap(find.text('Elanı göndər'));
    await tester.pumpAndSettle();

    expect(submitted, isTrue);
    expect(succeeded, isTrue);
  });

  testWidgets('shows the returned error and does not call onSuccess', (
    tester,
  ) async {
    var succeeded = false;
    await tester.pumpWidget(
      app(
        ListingReviewSection(
          draft: draft,
          submit: submitController(),
          onSuccess: () => succeeded = true,
          onSubmit: () async => 'Xəta baş verdi',
        ),
      ),
    );

    await tester.tap(find.text('Elanı göndər'));
    await tester.pumpAndSettle();

    expect(find.text('Xəta baş verdi'), findsOneWidget);
    expect(succeeded, isFalse);
  });
}

final class _Repository implements ListingRepository {
  const _Repository();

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
  }) async => Success(CarResponse(id: 1));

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

final class _Drafts implements ListingDraftStore {
  const _Drafts();

  @override
  Future<void> clear(int ownerId, {int? listingId}) async {}

  @override
  Future<void> clearAllForOwner(int ownerId) async {}

  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async => null;

  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) async {}
}

final class _Files implements ListingMediaFileStore {
  const _Files();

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
