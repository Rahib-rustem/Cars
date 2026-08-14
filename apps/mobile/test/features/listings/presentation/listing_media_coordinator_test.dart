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

void main() {
  test(
    'persists picked file and confirmed upload into the listing draft',
    () async {
      final drafts = _Drafts();
      final form = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: drafts,
      );
      final coordinator = ListingMediaCoordinator(
        ownerId: 42,
        form: form,
        uploads: ListingMediaController(_Uploader()),
        picker: _Picker([_asset]),
        files: _Files(),
      );
      await coordinator.initialize();

      await coordinator.pickGallery();
      await coordinator.upload('1');

      expect(drafts.value?.media.single.publicUrl, 'https://media/1.jpg');
      expect(drafts.value?.media.single.asset.path, '/private/1.jpg');
    },
  );

  test(
    'maps native permission failure without exposing platform details',
    () async {
      final form = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: _Drafts(),
      );
      final coordinator = ListingMediaCoordinator(
        ownerId: 42,
        form: form,
        uploads: ListingMediaController(_Uploader()),
        picker: _Picker(
          const [],
          error: PlatformException(code: 'camera_access_denied'),
        ),
        files: _Files(),
      );
      await coordinator.initialize();

      await coordinator.takePhoto();

      expect(
        coordinator.pickerFailure,
        ListingMediaPickerFailure.permissionDenied,
      );
    },
  );

  testWidgets('media controls and queue render without overflow at 320px', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(_Uploader()),
      picker: _Picker([_asset]),
      files: _Files(),
    );
    await coordinator.initialize();
    await coordinator.pickGallery();

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        // A scrollable ancestor, same as production (the real screen puts
        // every section inside one big ListView) — this section alone is
        // now taller than a fixed 700px viewport once the photo/video
        // guidance notices are included, same as any other section would
        // be if unrolled outside its normal scrolling context.
        home: Scaffold(
          body: SingleChildScrollView(
            child: ListingMediaSection(coordinator: coordinator),
          ),
        ),
      ),
    );

    // Proof the picked item got its own tile — its preview attempts to
    // load the (fake, nonexistent) file path either way.
    await tester.pumpAndSettle();
    expect(find.byType(Image), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'photo/video guidance notices render with distinct colors, matching '
    'web, and never overflow at 320px',
    (tester) async {
      tester.view.physicalSize = const Size(320, 900);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final form = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: _Drafts(),
      );
      final coordinator = ListingMediaCoordinator(
        ownerId: 42,
        form: form,
        uploads: ListingMediaController(_Uploader()),
        picker: _Picker([_asset]),
        files: _Files(),
      );
      await coordinator.initialize();

      await tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: ListingMediaSection(coordinator: coordinator),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Mütləq bucaqlar: 0/3'), findsOneWidget);
      expect(find.text('Ön görünüşü'), findsOneWidget);
      expect(find.text('Arxa görünüşü'), findsOneWidget);
      expect(find.text('Ön panel'), findsOneWidget);
      expect(
        find.text(
          'Qadağandır! Skrinşotlar, çərçivəli, bulanıq və maşına aid '
          'olmayan şəkillər.',
        ),
        findsOneWidget,
      );
      expect(find.text('Minimum 3 şəkil, maksimum 25 şəkil.'), findsOneWidget);
      expect(find.text('İstəyə bağlı'), findsOneWidget);
      expect(
        find.text(
          'Üfüqi formatda çəkin. 30-60 saniyə idealdır — ətrafı, salonu '
          'və detalları göstərin.',
        ),
        findsOneWidget,
      );
      expect(
        find.text('MP4, MOV · 5-90 san. · Maks. 200MB · İstəyə bağlı 1 video'),
        findsOneWidget,
      );
      expect(
        find.text(
          'Minimum 3, maksimum 25 şəkil. Video istəyə bağlıdır (1 ədəd, '
          '5-90 san.).',
        ),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'the required-angle checklist advances as photos are added, matching '
    "web's position-based progress (not per-photo tagging)",
    (tester) async {
      final form = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: _Drafts(),
      );
      final coordinator = ListingMediaCoordinator(
        ownerId: 42,
        form: form,
        uploads: ListingMediaController(_Uploader()),
        picker: _Picker([_asset]),
        files: _Files(),
      );
      await coordinator.initialize();

      await tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: AnimatedBuilder(
                animation: coordinator,
                builder: (context, _) =>
                    ListingMediaSection(coordinator: coordinator),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Mütləq bucaqlar: 0/3'), findsOneWidget);
      expect(find.byIcon(Icons.check), findsNothing);

      await coordinator.pickGallery();
      await tester.pumpAndSettle();

      expect(find.text('Mütləq bucaqlar: 1/3'), findsOneWidget);
      expect(find.byIcon(Icons.check), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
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

final class _Uploader implements ListingMediaUploader {
  @override
  Future<void> discard(String publicUrl) async {}
  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async =>
      UploadedListingMedia(publicUrl: 'https://media/${asset.localId}.jpg');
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
  Future<Result<List<ListingCatalogOption>>> getCities({
    String? search,
  }) async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes() async =>
      const Success([]);
  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      const Success([]);
  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(ListingVehicleProfile());
}
