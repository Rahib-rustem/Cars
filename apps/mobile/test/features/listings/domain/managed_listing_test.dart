import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

void main() {
  ManagedListing listing({
    ManagedListingStatus status = ManagedListingStatus.active,
    DateTime? createdAt,
    DateTime? bumpedAt,
  }) => ManagedListing(
    id: 1,
    make: 'BMW',
    model: 'X5',
    status: status,
    createdAt: createdAt,
    bumpedAt: bumpedAt,
  );

  test('eligible once 24h have passed since creation, with no prior bump', () {
    final justOver = listing(
      createdAt: DateTime.now().subtract(const Duration(hours: 24, minutes: 1)),
    );
    final justUnder = listing(
      createdAt: DateTime.now().subtract(
        const Duration(hours: 23, minutes: 59),
      ),
    );

    expect(justOver.bumpEligible, isTrue);
    expect(justUnder.bumpEligible, isFalse);
  });

  test('anchors the cooldown on the last bump, not the original creation', () {
    final recentlyBumped = listing(
      createdAt: DateTime.now().subtract(const Duration(days: 10)),
      bumpedAt: DateTime.now().subtract(const Duration(hours: 1)),
    );
    final longAgoBumped = listing(
      createdAt: DateTime.now().subtract(const Duration(days: 10)),
      bumpedAt: DateTime.now().subtract(const Duration(hours: 25)),
    );

    expect(recentlyBumped.bumpEligible, isFalse);
    expect(longAgoBumped.bumpEligible, isTrue);
  });

  test('never eligible without a creation date to anchor the cooldown', () {
    expect(listing().bumpEligible, isFalse);
  });

  test('a sold listing is never eligible regardless of timing', () {
    final sold = listing(
      status: ManagedListingStatus.sold,
      createdAt: DateTime.now().subtract(const Duration(days: 10)),
    );

    expect(sold.bumpEligible, isFalse);
  });

  test('an expired listing is eligible — the bump reactivates it', () {
    final expired = listing(
      status: ManagedListingStatus.expired,
      createdAt: DateTime.now().subtract(const Duration(days: 40)),
    );

    expect(expired.bumpEligible, isTrue);
  });

  test('pending and rejected listings are never eligible', () {
    for (final status in [
      ManagedListingStatus.pendingReview,
      ManagedListingStatus.rejected,
    ]) {
      final other = listing(
        status: status,
        createdAt: DateTime.now().subtract(const Duration(days: 10)),
      );
      expect(other.bumpEligible, isFalse, reason: status.name);
    }
  });

  test('nextBumpEligibleAt is exactly 24h after the anchor', () {
    final anchor = DateTime(2026, 1, 1, 12);
    final listingWithBump = listing(
      createdAt: DateTime(2026, 1, 1),
      bumpedAt: anchor,
    );

    expect(listingWithBump.nextBumpEligibleAt, DateTime(2026, 1, 2, 12));
  });
}
