import 'package:avtoline_mobile/src/features/notifications/domain/notification_destination.dart';

final class NotificationRouteResolver {
  const NotificationRouteResolver();

  NotificationDestination? resolve(Map<String, dynamic> data) {
    final type = _string(data['routeType'] ?? data['type'] ?? data['category']);
    if (_isInquiry(type)) {
      final id = _positiveInt(
        data['resourceId'] ?? data['inquiryId'] ?? _metadata(data)['inquiryId'],
      );
      return id == null ? null : InquiryNotificationDestination(id);
    }
    if (_isListing(type)) {
      final id = _positiveInt(
        data['resourceId'] ??
            data['listingId'] ??
            data['carId'] ??
            _metadata(data)['carId'],
      );
      return id == null ? null : ListingNotificationDestination(id);
    }
    if (_isManagedListing(type)) {
      return const ManagedListingsNotificationDestination();
    }
    if (_isBusiness(type)) return const ProfileNotificationDestination();
    if (type?.toUpperCase() == 'WEEKLY_REPORT') {
      return const DashboardNotificationDestination();
    }
    if (type?.toUpperCase() == 'TEAM_INVITATION') {
      return const TeamInvitationsNotificationDestination();
    }
    return null;
  }

  bool _isInquiry(String? value) => const {
    'INQUIRY',
    'INQUIRY_RECEIVED',
    'INQUIRY_REPLIED',
  }.contains(value?.toUpperCase());

  bool _isListing(String? value) =>
      const {'LISTING', 'CAR_APPROVED'}.contains(value?.toUpperCase());

  bool _isManagedListing(String? value) => const {
    'CAR_REJECTED',
    'CAR_SOLD',
    'LISTING_SUBMITTED',
    'LISTING_DRAFT_EXPIRING',
  }.contains(value?.toUpperCase());

  bool _isBusiness(String? value) => const {
    'BUSINESS_APPROVED',
    'BUSINESS_REJECTED',
    'DEALER_VERIFIED',
    'DEALER_PROFILE_CHANGE_APPROVED',
    'DEALER_VERIFICATION_REJECTED',
    'DEALER_DISABLED',
  }.contains(value?.toUpperCase());

  Map<String, dynamic> _metadata(Map<String, dynamic> data) {
    final value = data['metadata'];
    return value is Map ? Map<String, dynamic>.from(value) : const {};
  }

  String? _string(Object? value) => value is String ? value.trim() : null;

  int? _positiveInt(Object? value) {
    final parsed = switch (value) {
      int number => number,
      String text => int.tryParse(text),
      _ => null,
    };
    return parsed != null && parsed > 0 ? parsed : null;
  }
}
