import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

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
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_review_step.dart';

void main() {
  testWidgets('review actions render without overflow at 320px', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: ListingReviewStep(
            draft: const ListingDraft(
              makeName: 'Mercedes-Benz',
              modelName: 'GLE 450 4MATIC',
              year: 2025,
              commercial: ListingCommercialDetails(price: '125000'),
            ),
            submit: ListingSubmitController(
              ownerId: 42,
              repository: const _Repository(),
              drafts: const _Drafts(),
              files: const _Files(),
            ),
            onBack: () {},
            onSuccess: () {},
            minimumImages: 3,
          ),
        ),
      ),
    );

    expect(find.text('Elanı yoxlayın'), findsOneWidget);
    expect(find.text('Elanı göndər'), findsOneWidget);
    expect(tester.takeException(), isNull);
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
