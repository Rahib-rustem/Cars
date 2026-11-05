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
/// MEDIA-MOB-020). Before 2026-11-02 the tile only turned red with an icon; the reason was lost.
void main() {
  Future<ListingMediaCoordinator> refusedUpload(
    String code, {
    Map<String, Object?>? params,
  }) async {
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: _Drafts(),
      ),
      uploads: ListingMediaController(_RefusingUploader(code, params: params)),
      picker: _Picker([_asset]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    return coordinator;
  }

  Future<void> show(
    WidgetTester tester,
    ListingMediaCoordinator c, {
    String locale = 'az',
  }) async {
    await tester.pumpWidget(
      MaterialApp(
        locale: Locale(locale),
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

  Future<ListingMediaCoordinator> pickedAndRefused(
    WidgetTester tester,
    String code, {
    Map<String, Object?>? params,
  }) async {
    final c = await refusedUpload(code, params: params);
    final pick = c.pickGallery();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1600));
    await pick;
    return c;
  }

  testWidgets('the server reason (media.image_blurry) is shown to the user', (
    tester,
  ) async {
    final c = await pickedAndRefused(tester, 'media.image_blurry');
    expect(c.uploads.items.single.failure?.code, 'media.image_blurry');
    await show(tester, c);
    expect(
      find.text('Şəkil çox bulanıqdır — daha aydın şəkil yükləyin'),
      findsOneWidget,
    );
    expect(find.text('Yükləmə alınmadı — yenidən cəhd edin'), findsNothing);
  });

  testWidgets('a too-small photo shows its real size and the allowed range', (
    tester,
  ) async {
    final c = await pickedAndRefused(
      tester,
      'media.image_dimensions',
      params: {'width': 500, 'height': 375, 'min': 640, 'max': 10000},
    );
    await show(tester, c);
    expect(
      find.text(
        'Şəklin ölçüsü 500×375px — tələb olunan aralıq: 640px - 10000px (ən qısa/uzun kənar)',
      ),
      findsOneWidget,
    );
  });

  testWidgets('the reason follows the app language (en, ru)', (tester) async {
    final c = await pickedAndRefused(tester, 'media.image_screenshot');
    await show(tester, c, locale: 'en');
    expect(
      find.text('Screenshots and screen captures are not allowed'),
      findsOneWidget,
    );
    await show(tester, c, locale: 'ru');
    expect(
      find.text('Скриншоты и снимки экрана не принимаются'),
      findsOneWidget,
    );
  });

  testWidgets('a code with no text of its own falls back to the general line', (
    tester,
  ) async {
    final c = await pickedAndRefused(tester, 'media.something_new');
    await show(tester, c);
    expect(find.text('Yükləmə alınmadı — yenidən cəhd edin'), findsOneWidget);
  });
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
  _RefusingUploader(this.code, {this.params});
  final String code;
  final Map<String, Object?>? params;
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
        data: {
          'status': 400,
          'code': code,
          if (params != null) 'params': params,
        },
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
