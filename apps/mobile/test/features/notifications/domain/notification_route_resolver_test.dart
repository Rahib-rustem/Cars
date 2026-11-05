import 'package:avtoline_mobile/src/features/notifications/domain/notification_destination.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_route_resolver.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const resolver = NotificationRouteResolver();

  test('routes inquiry push using a positive opaque resource id', () {
    final result = resolver.resolve({
      'routeType': 'INQUIRY',
      'resourceId': '42',
    });

    expect(result, isA<InquiryNotificationDestination>());
    expect((result! as InquiryNotificationDestination).inquiryId, 42);
    expect(result.requiresAuthentication, isTrue);
  });

  test('routes known listing notification categories', () {
    final result = resolver.resolve({'category': 'CAR_APPROVED', 'carId': 81});

    expect(result, isA<ListingNotificationDestination>());
    expect((result! as ListingNotificationDestination).listingId, 81);
    expect(result.requiresAuthentication, isFalse);
  });

  test('accepts current websocket-style inquiry metadata', () {
    final result = resolver.resolve({
      'category': 'INQUIRY_REPLIED',
      'metadata': {'inquiryId': 9},
    });

    expect((result! as InquiryNotificationDestination).inquiryId, 9);
  });

  test('routes non-public listing outcomes to managed listings', () {
    for (final category in const [
      'CAR_REJECTED',
      'CAR_SOLD',
      'LISTING_SUBMITTED',
    ]) {
      final result = resolver.resolve({'category': category, 'carId': '81'});
      expect(result, isA<ManagedListingsNotificationDestination>());
      expect(result!.requiresAuthentication, isTrue);
    }
  });

  test('routes business account outcomes to profile', () {
    for (final category in const [
      'BUSINESS_APPROVED',
      'BUSINESS_REJECTED',
      'DEALER_VERIFIED',
      'DEALER_PROFILE_CHANGE_APPROVED',
      'DEALER_VERIFICATION_REJECTED',
      'DEALER_DISABLED',
    ]) {
      expect(
        resolver.resolve({'category': category}),
        isA<ProfileNotificationDestination>(),
      );
    }
  });

  test('rejects arbitrary links, unknown types, and invalid ids', () {
    expect(resolver.resolve({'link': 'https://evil.example/redirect'}), isNull);
    expect(resolver.resolve({'routeType': 'ADMIN', 'resourceId': '1'}), isNull);
    expect(
      resolver.resolve({'routeType': 'LISTING', 'resourceId': '-2'}),
      isNull,
    );
  });

  test('the weekly report opens the dealer dashboard', () {
    final result = const NotificationRouteResolver().resolve({
      'category': 'WEEKLY_REPORT',
      'link': '/dashboard',
    });

    expect(result, isA<DashboardNotificationDestination>());
    expect(result!.requiresAuthentication, isTrue);
  });

  test('drafts about to be deleted open my listings', () {
    expect(
      const NotificationRouteResolver().resolve({'category': 'LISTING_DRAFT_EXPIRING'}),
      isA<ManagedListingsNotificationDestination>(),
    );
  });

  test('a team invitation opens my invitations', () {
    expect(
      const NotificationRouteResolver().resolve({'category': 'TEAM_INVITATION'}),
      isA<TeamInvitationsNotificationDestination>(),
    );
  });
}
