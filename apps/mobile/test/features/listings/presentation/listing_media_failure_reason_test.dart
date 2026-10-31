import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_picker.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_media_section.dart';

/// What the app shows when the server refuses an upload (docs/flows/media/CASES.md
/// MEDIA-MOB-020/021). Today the tile only turns red with an icon; the reason is lost.
void main() {
  Future<ListingMediaCoordinator> refusedUpload(String code) async {
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: _Drafts(),
      ),
      uploads: ListingMediaController(_RefusingUploader(code)),
      picker: _Picker([_asset]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    return coordinator;
  }

  Future<void> show(WidgetTester tester, ListingMediaCoordinator c) async {
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: ListingMediaSection(coordinator: c),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'a refused upload is marked failed (red tile + icon), the photo stays retryable',
    (tester) async {
      final c = await refusedUpload('media.image_blurry');
      final pick = c.pickGallery();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1600));
      await pick;
      expect(c.uploads.items.single.status, ListingMediaUploadStatus.failed);
      await show(tester, c);
      expect(find.byIcon(Icons.error_outline), findsOneWidget);
      expect(c.readyForSubmit, isFalse);
    },
  );

  testWidgets(
    'the server reason (media.image_blurry) is shown to the user — BUG MEDIA-MOB-020',
    (tester) async {
      final c = await refusedUpload('media.image_blurry');
      final pick = c.pickGallery();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1600));
      await pick;
      await show(tester, c);
      expect(find.textContaining('bulanıq'), findsWidgets);
      expect(find.textContaining('aydın'), findsOneWidget);
    },
    skip:
        true, // BUG MEDIA-MOB-020: the reason is dropped in ListingMediaController.upload (on Object)
  );
}

const _asset = ListingMediaAsset(
  localId: '1',
  path: '/temporary/1.jpg',
  filename: '1.jpg',
  contentType: 'image/jpeg',
  sizeBytes: 1024,
  type: ListingMediaType.image,
);

final class _RefusingUploader implements ListingMediaUploader {
  _RefusingUploader(this.code);
  final String code;
  @override
  Future<void> discard(String publicUrl) async {}

  @override
  Future<bool> isStored(String publicUrl) async => true;
  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async {
    final options = RequestOptions(path: '/api/mobile/v1/media/confirm');
    throw DioException(
      requestOptions: options,
      type: DioExceptionType.badResponse,
      response: Response(
        requestOptions: options,
        statusCode: 400,
        data: {'status': 400, 'code': code},
      ),
    );
  }
}

final class _Picker implements ListingMediaPicker {
  _Picker(this.values, {this.error});
  final List<ListingMediaAsset> values;
  final PlatformException? error;

  Never _throw() => throw error!;

  @override
  Future<List<ListingMediaAsset>> pickGalleryImages() async =>
      error == null ? values : _throw();
  @override
  Future<ListingMediaAsset?> pickVideo() async =>
      error == null ? values.firstOrNull : _throw();
  @override
  Future<ListingMediaAsset?> recordVideo() async =>
      error == null ? values.firstOrNull : _throw();
  @override
  Future<ListingMediaAsset?> takePhoto() async =>
      error == null ? values.firstOrNull : _throw();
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
  }) async => ListingMediaAsset(
    localId: asset.localId,
    path: '/private/${asset.filename}',
    filename: asset.filename,
    contentType: asset.contentType,
    sizeBytes: asset.sizeBytes,
    type: asset.type,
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

final class _Catalog implements ListingCatalogRepository {
  const _Catalog();
  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);
  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() async =>
      const Success([]);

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
      const Success([]);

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
      const Success([]);
  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(ListingVehicleProfile());
}
