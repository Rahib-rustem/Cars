import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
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
        isAnonymous: false,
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
        isAnonymous: false,
      );
      await coordinator.initialize();

      await coordinator.takePhoto();

      expect(
        coordinator.pickerFailure,
        ListingMediaPickerFailure.permissionDenied,
      );
    },
  );

  test('an authenticated author auto-uploads a photo the moment it is picked, '
      'without waiting for a separate upload tap', () async {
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
      isAnonymous: false,
    );
    await coordinator.initialize();

    await coordinator.pickGallery();

    expect(
      coordinator.uploads.items.single.status,
      ListingMediaUploadStatus.uploaded,
    );
    expect(
      coordinator.uploads.items.single.uploaded?.publicUrl,
      'https://media/1.jpg',
    );
  });

  test('a guest author (no session yet) auto-uploads a photo for real too — '
      'draftId-scoped uploading replaced the old simulated preloader, '
      'matching web', () async {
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
      isAnonymous: true,
    );
    await coordinator.initialize();

    await coordinator.pickGallery();

    // Settles to uploaded with a real publicUrl — a guest's upload is no
    // longer deferred or faked; it goes through the exact same real
    // upload() call an authenticated pick does (see ApiListingMediaUploader
    // threading a draftId through presign/confirm when isAnonymous).
    expect(
      coordinator.uploads.items.single.status,
      ListingMediaUploadStatus.uploaded,
    );
    expect(
      coordinator.uploads.items.single.uploaded?.publicUrl,
      'https://media/1.jpg',
    );
  });

  test('a picked video never uploads straight away — it always surfaces as '
      'a trim candidate first, matching web always opening VideoTrimModal',
      () async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final uploader = _Uploader();
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(uploader),
      picker: _Picker([_overLengthVideo]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();

    await coordinator.pickVideo();

    expect(coordinator.trimCandidate?.localId, _overLengthVideo.localId);
    expect(coordinator.uploads.items, isEmpty);
    expect(uploader.lastUploaded, isNull);
  });

  test('a video outside the raw-eligible duration window is rejected '
      'outright, never surfacing as a trim candidate', () async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final tooLong = _overLengthVideo.copyWithTrim(
      durationSeconds: ListingMediaAsset.maxRawVideoSecondsBeforeTrim + 1,
    );
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(_Uploader()),
      picker: _Picker([tooLong]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();

    await coordinator.pickVideo();

    expect(coordinator.trimCandidate, isNull);
    expect(coordinator.addFailure, ListingMediaAddFailure.badDuration);
  });

  test('confirming a genuine sub-range persists, adds, and uploads the '
      'video with that trim range threaded through', () async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final uploader = _Uploader();
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(uploader),
      picker: _Picker([_overLengthVideo]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    await coordinator.pickVideo();

    final ok = await coordinator.confirmTrim(10, 70);

    expect(ok, isTrue);
    expect(coordinator.trimCandidate, isNull);
    expect(coordinator.uploads.items.single.status, ListingMediaUploadStatus.uploaded);
    expect(uploader.lastUploaded?.trimStartSeconds, 10);
    expect(uploader.lastUploaded?.trimEndSeconds, 70);
  });

  test('confirming the full range of a clip that already fits uploads the '
      'untouched source — no trim params sent, matching web\'s safety guard',
      () async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final uploader = _Uploader();
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(uploader),
      picker: _Picker([_inRangeVideo]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    await coordinator.pickVideo();

    final ok = await coordinator.confirmTrim(0, _inRangeVideo.durationSeconds!);

    expect(ok, isTrue);
    expect(uploader.lastUploaded?.trimStartSeconds, isNull);
    expect(uploader.lastUploaded?.trimEndSeconds, isNull);
  });

  test('a failed confirm leaves the trim candidate in place for a retry, '
      'instead of silently losing the pick', () async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(_Uploader(fail: true)),
      picker: _Picker([_overLengthVideo]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    await coordinator.pickVideo();

    final ok = await coordinator.confirmTrim(10, 70);

    expect(ok, isFalse);
    expect(coordinator.trimCandidate?.localId, _overLengthVideo.localId);
    expect(coordinator.trimSubmitFailed, isTrue);
  });

  test('cancelling a trim candidate discards the pick without adding or '
      'uploading anything', () async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final uploader = _Uploader();
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(uploader),
      picker: _Picker([_overLengthVideo]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    await coordinator.pickVideo();

    coordinator.cancelTrim();

    expect(coordinator.trimCandidate, isNull);
    expect(coordinator.uploads.items, isEmpty);
    expect(uploader.lastUploaded, isNull);
  });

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
      isAnonymous: false,
    );
    await coordinator.initialize();

    // The coordinator now pads a real upload out to a minimum visible
    // duration (see ListingMediaCoordinator._pick) — a genuine
    // Future.delayed. Not awaited directly: nothing pumps while a bare
    // `await` is blocked on it, so flutter_test's fake clock — which
    // only ever advances via pump() — would never reach it and the
    // timer would never fire. pump(duration) explicitly elapses past it
    // instead, same as a real tap+pumpAndSettle interaction implicitly
    // does in production. This all has to finish *before* pumpWidget
    // below: that widget tree is built once from whatever's already in
    // coordinator.uploads at that moment (there's no Riverpod/listenable
    // wrapper here to make it react to a later notifyListeners()).
    final pick = coordinator.pickGallery();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1600));
    await pick;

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
    await tester.pumpAndSettle();

    // Proof the picked item got its own tile — its preview attempts to
    // load the (fake, nonexistent) file path either way.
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
        isAnonymous: false,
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
          'Qadağandır! Skrinşotlar, çərçivəli, bulanıq və avtomobilə aid '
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
        isAnonymous: false,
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

      // No photos yet: all three slots show their ghost guide illustration.
      expect(find.text('Mütləq bucaqlar: 0/3'), findsOneWidget);
      expect(find.text('Ön görünüşü'), findsOneWidget);
      expect(find.byType(SvgPicture), findsNWidgets(3));
      expect(find.byType(Image), findsNothing);

      // Not a bare await: the coordinator now pads a real upload out to
      // a minimum visible duration (see ListingMediaCoordinator._pick),
      // a genuine Future.delayed that needs flutter_test's fake clock
      // explicitly elapsed past it — nothing pumps while stuck on a
      // direct `await`, so the timer would never fire.
      final pick = coordinator.pickGallery();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1600));
      await pick;
      await tester.pumpAndSettle();

      // The picked photo lands in the first slot, replacing its ghost
      // guide in place — not appended somewhere below it — so only two
      // ghost illustrations (and no "Ön görünüşü" label) remain.
      expect(find.text('Mütləq bucaqlar: 1/3'), findsOneWidget);
      expect(find.text('Ön görünüşü'), findsNothing);
      expect(find.byType(SvgPicture), findsNWidgets(2));
      expect(find.byType(Image), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('only the first photo gets the primary-photo badge', (
    tester,
  ) async {
    final form = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
    );
    final coordinator = ListingMediaCoordinator(
      ownerId: 42,
      form: form,
      uploads: ListingMediaController(_Uploader()),
      picker: _Picker([_asset, _secondAsset]),
      files: _Files(),
      isAnonymous: false,
    );
    await coordinator.initialize();
    // Not a bare await: the coordinator now pads a real upload out to
    // a minimum visible duration (see ListingMediaCoordinator._pick),
    // a genuine Future.delayed that needs flutter_test's fake clock
    // explicitly elapsed past it — nothing pumps while stuck on a
    // direct `await`, so the timer would never fire.
    final pick = coordinator.pickGallery();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1600));
    await pick;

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

    expect(find.text('Əsas şəkil'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'long-press-dragging a photo tile onto another reorders the images, '
    'moving the primary-photo badge with it',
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
        picker: _Picker([_asset, _secondAsset]),
        files: _Files(),
        isAnonymous: false,
      );
      await coordinator.initialize();
      // Not a bare await: the coordinator now pads a real upload out to
      // a minimum visible duration (see ListingMediaCoordinator._pick),
      // a genuine Future.delayed that needs flutter_test's fake clock
      // explicitly elapsed past it — nothing pumps while stuck on a
      // direct `await`, so the timer would never fire.
      final pick = coordinator.pickGallery();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1600));
      await pick;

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
      await tester.pumpAndSettle();

      expect(
        coordinator.uploads.items.map((item) => item.asset.localId).toList(),
        ['1', '2'],
      );

      final secondTile = find.byKey(const ValueKey('2'));
      final firstTile = find.byKey(const ValueKey('1'));
      final gesture = await tester.startGesture(tester.getCenter(secondTile));
      await tester.pump(const Duration(milliseconds: 600));
      await gesture.moveTo(tester.getCenter(firstTile));
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();

      expect(
        coordinator.uploads.items.map((item) => item.asset.localId).toList(),
        ['2', '1'],
        reason:
            'dropping the second tile onto the first moves it there, '
            'same as web drag-to-reorder',
      );
      expect(find.text('Əsas şəkil'), findsOneWidget);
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

const _secondAsset = ListingMediaAsset(
  localId: '2',
  path: '/temporary/2.jpg',
  filename: '2.jpg',
  contentType: 'image/jpeg',
  sizeBytes: 1024,
  type: ListingMediaType.image,
);

/// Longer than maxVideoSeconds (90) but within the raw ceiling (600) —
/// exactly the shape that must surface as [ListingMediaCoordinator.
/// trimCandidate] rather than uploading straight away.
const _overLengthVideo = ListingMediaAsset(
  localId: 'v1',
  path: '/temporary/v1.mp4',
  filename: 'v1.mp4',
  contentType: 'video/mp4',
  sizeBytes: 2048,
  type: ListingMediaType.video,
  durationSeconds: 300,
);

/// Already within [minVideoSeconds, maxVideoSeconds] — still always offers
/// the trim screen (matches web's VideoTrimModal always opening), but a
/// confirmed full-range selection must skip sending trim params.
const _inRangeVideo = ListingMediaAsset(
  localId: 'v2',
  path: '/temporary/v2.mp4',
  filename: 'v2.mp4',
  contentType: 'video/mp4',
  sizeBytes: 2048,
  type: ListingMediaType.video,
  durationSeconds: 40,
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
    durationSeconds: asset.durationSeconds,
    trimStartSeconds: asset.trimStartSeconds,
    trimEndSeconds: asset.trimEndSeconds,
  );
}

final class _Uploader implements ListingMediaUploader {
  _Uploader({this.fail = false});

  final bool fail;

  /// The asset [upload] was last called with — lets a test assert what
  /// trim range (if any) actually made it through to the uploader.
  ListingMediaAsset? lastUploaded;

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
    lastUploaded = asset;
    if (fail) throw Exception('upload failed');
    return UploadedListingMedia(publicUrl: 'https://media/${asset.localId}.jpg');
  }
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
