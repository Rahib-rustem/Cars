sealed class NotificationDestination {
  const NotificationDestination();
  bool get requiresAuthentication;
}

final class ListingNotificationDestination extends NotificationDestination {
  const ListingNotificationDestination(this.listingId);
  final int listingId;
  @override
  bool get requiresAuthentication => false;
}

final class InquiryNotificationDestination extends NotificationDestination {
  const InquiryNotificationDestination(this.inquiryId);
  final int inquiryId;
  @override
  bool get requiresAuthentication => true;
}
