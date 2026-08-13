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

  test('rejects arbitrary links, unknown types, and invalid ids', () {
    expect(resolver.resolve({'link': 'https://evil.example/redirect'}), isNull);
    expect(resolver.resolve({'routeType': 'ADMIN', 'resourceId': '1'}), isNull);
    expect(
      resolver.resolve({'routeType': 'LISTING', 'resourceId': '-2'}),
      isNull,
    );
  });
}
