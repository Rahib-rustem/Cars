import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/data/secure_listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
  });

  test('round-trips an owner-scoped versioned draft', () async {
    const storage = FlutterSecureStorage();
    final store = SecureListingDraftStore(
      storage,
      clock: () => DateTime.utc(2026, 8, 13),
    );
    const draft = ListingDraft(
      makeId: 'bmw',
      makeName: 'BMW',
      modelId: 'x5',
      modelName: 'X5',
      year: 2024,
      vehicle: ListingVehicleSelection(
        generationId: 'g05',
        generationName: 'G05',
      ),
      commercial: ListingCommercialDetails(
        price: '45000',
        mileage: '12000',
        condition: ListingCondition.used,
      ),
      media: [
        ListingMediaDraftItem(
          asset: ListingMediaAsset(
            localId: '1',
            path: '/private/1.jpg',
            filename: '1.jpg',
            contentType: 'image/jpeg',
            sizeBytes: 1024,
            type: ListingMediaType.image,
          ),
          publicUrl: 'https://media/1.jpg',
        ),
      ],
    );

    await store.write(42, draft);
    final restored = await store.read(42);

    expect(restored?.makeId, 'bmw');
    expect(restored?.modelId, 'x5');
    expect(restored?.year, 2024);
    expect(restored?.vehicle.generationId, 'g05');
    expect(restored?.commercial.price, '45000');
    expect(restored?.commercial.condition, ListingCondition.used);
    expect(restored?.media.single.publicUrl, 'https://media/1.jpg');
    expect(await store.read(7), isNull);
  });

  test('deletes incompatible draft schema instead of guessing', () async {
    const storage = FlutterSecureStorage();
    FlutterSecureStorage.setMockInitialValues({
      'listing_draft_v8_owner_42_create': jsonEncode({
        'schemaVersion': SecureListingDraftStore.schemaVersion + 1,
        'draft': <String, Object?>{'makeId': 'bmw'},
      }),
    });
    final store = SecureListingDraftStore(storage);

    expect(await store.read(42), isNull);
    expect(await storage.read(key: 'listing_draft_v8_owner_42_create'), isNull);
  });

  test('deletes corrupted draft without surfacing a startup failure', () async {
    const storage = FlutterSecureStorage();
    FlutterSecureStorage.setMockInitialValues({
      'listing_draft_v8_owner_42_create': '{not-json',
    });
    final store = SecureListingDraftStore(storage);

    expect(await store.read(42), isNull);
    expect(await storage.read(key: 'listing_draft_v8_owner_42_create'), isNull);
  });

  test('removes the previous schema key during migration', () async {
    const storage = FlutterSecureStorage();
    FlutterSecureStorage.setMockInitialValues({
      'listing_draft_v1_owner_42': '{}',
      'listing_draft_v2_owner_42': '{}',
      'listing_draft_v3_owner_42': '{}',
      'listing_draft_v4_owner_42': '{}',
      'listing_draft_v5_owner_42': '{}',
      'listing_draft_v6_owner_42': '{}',
      'listing_draft_v7_owner_42_create': '{}',
      'listing_draft_v7_owner_42_edit_7': '{}',
    });
    final store = SecureListingDraftStore(storage);

    expect(await store.read(42), isNull);
    expect(await storage.read(key: 'listing_draft_v1_owner_42'), isNull);
    expect(await storage.read(key: 'listing_draft_v2_owner_42'), isNull);
    expect(await storage.read(key: 'listing_draft_v3_owner_42'), isNull);
    expect(await storage.read(key: 'listing_draft_v4_owner_42'), isNull);
    expect(await storage.read(key: 'listing_draft_v5_owner_42'), isNull);
    expect(await storage.read(key: 'listing_draft_v6_owner_42'), isNull);
    expect(await storage.read(key: 'listing_draft_v7_owner_42_create'), isNull);

    await store.read(42, listingId: 7);
    expect(await storage.read(key: 'listing_draft_v7_owner_42_edit_7'), isNull);
  });

  test('keeps create and edit drafts in separate owner scopes', () async {
    const storage = FlutterSecureStorage();
    final store = SecureListingDraftStore(storage);

    await store.write(42, const ListingDraft(makeName: 'BMW'));
    await store.write(
      42,
      const ListingDraft(listingId: 7, makeName: 'Audi'),
      listingId: 7,
    );

    expect((await store.read(42))?.makeName, 'BMW');
    expect((await store.read(42, listingId: 7))?.makeName, 'Audi');
  });

  test(
    'clearAllForOwner removes every current and legacy draft key for that owner only',
    () async {
      const storage = FlutterSecureStorage();
      FlutterSecureStorage.setMockInitialValues({
        'listing_draft_v8_owner_42_create': '{}',
        'listing_draft_v8_owner_42_edit_7': '{}',
        'listing_draft_v3_owner_42': '{}',
        'listing_draft_v8_owner_99_create': '{}',
      });
      final store = SecureListingDraftStore(storage);

      await store.clearAllForOwner(42);

      expect(
        await storage.read(key: 'listing_draft_v8_owner_42_create'),
        isNull,
      );
      expect(
        await storage.read(key: 'listing_draft_v8_owner_42_edit_7'),
        isNull,
      );
      expect(await storage.read(key: 'listing_draft_v3_owner_42'), isNull);
      expect(
        await storage.read(key: 'listing_draft_v8_owner_99_create'),
        isNotNull,
      );
    },
  );
}
