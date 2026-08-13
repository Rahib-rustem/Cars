import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';

final class SecureListingDraftStore implements ListingDraftStore {
  SecureListingDraftStore(this._storage, {DateTime Function()? clock})
    : _clock = clock ?? DateTime.now;

  static const schemaVersion = 8;
  static const _keyPrefix = 'listing_draft_v8_owner_';
  static const _legacyKeyPrefixes = [
    'listing_draft_v1_owner_',
    'listing_draft_v2_owner_',
    'listing_draft_v3_owner_',
    'listing_draft_v4_owner_',
    'listing_draft_v5_owner_',
    'listing_draft_v6_owner_',
    'listing_draft_v7_owner_',
  ];

  final FlutterSecureStorage _storage;
  final DateTime Function() _clock;

  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async {
    final key = _key(ownerId, listingId);
    final encoded = await _storage.read(key: key);
    if (encoded == null) {
      for (final prefix in _legacyKeyPrefixes) {
        await _storage.delete(key: '$prefix$ownerId');
        await _storage.delete(
          key:
              '$prefix${ownerId}_${listingId == null ? 'create' : 'edit_$listingId'}',
        );
      }
      return null;
    }

    try {
      final envelope = jsonDecode(encoded) as Map<String, Object?>;
      if (envelope['schemaVersion'] != schemaVersion) {
        await _storage.delete(key: key);
        return null;
      }
      return ListingDraft.fromJson(envelope['draft'] as Map<String, Object?>);
    } on Object {
      await _storage.delete(key: key);
      return null;
    }
  }

  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) {
    final envelope = jsonEncode({
      'schemaVersion': schemaVersion,
      'savedAt': _clock().toUtc().toIso8601String(),
      'draft': draft.toJson(),
    });
    return _storage.write(key: _key(ownerId, listingId), value: envelope);
  }

  @override
  Future<void> clear(int ownerId, {int? listingId}) =>
      _storage.delete(key: _key(ownerId, listingId));

  @override
  Future<void> clearAllForOwner(int ownerId) async {
    final ownerPrefixes = [
      '$_keyPrefix${ownerId}_',
      for (final legacy in _legacyKeyPrefixes) '$legacy${ownerId}_',
    ];
    final ownerExactKeys = {
      for (final legacy in _legacyKeyPrefixes) '$legacy$ownerId',
    };
    final keys = (await _storage.readAll()).keys.toList();
    for (final key in keys) {
      if (ownerExactKeys.contains(key) || ownerPrefixes.any(key.startsWith)) {
        await _storage.delete(key: key);
      }
    }
  }

  static String _key(int ownerId, int? listingId) =>
      '$_keyPrefix${ownerId}_${listingId == null ? 'create' : 'edit_$listingId'}';
}
