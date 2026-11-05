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

final class ManagedListingsNotificationDestination
    extends NotificationDestination {
  const ManagedListingsNotificationDestination();
  @override
  bool get requiresAuthentication => true;
}

final class ProfileNotificationDestination extends NotificationDestination {
  const ProfileNotificationDestination();
  @override
  bool get requiresAuthentication => true;
}

/// The dealer's overview (e.g. the Monday weekly report).
final class DashboardNotificationDestination extends NotificationDestination {
  const DashboardNotificationDestination();
  @override
  bool get requiresAuthentication => true;
}

/// Invitations to a salon's team for the signed-in user.
final class TeamInvitationsNotificationDestination extends NotificationDestination {
  const TeamInvitationsNotificationDestination();
  @override
  bool get requiresAuthentication => true;
}
