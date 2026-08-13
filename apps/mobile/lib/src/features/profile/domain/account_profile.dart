final class AccountProfile {
  const AccountProfile({
    required this.id,
    required this.phone,
    required this.role,
    required this.activeListings,
    required this.pendingListings,
    required this.totalListings,
    required this.canDeleteAccount,
    this.email,
    this.firstName,
    this.lastName,
  });

  final int id;
  final String phone;
  final String role;
  final String? email;
  final String? firstName;
  final String? lastName;
  final int activeListings;
  final int pendingListings;
  final int totalListings;
  final bool canDeleteAccount;
}

final class AccountProfileDraft {
  const AccountProfileDraft({
    required this.firstName,
    required this.lastName,
    required this.email,
  });

  final String firstName;
  final String lastName;
  final String email;
}
