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
    this.dealerId,
    this.companyName,
    this.businessType,
    this.dealerVerified = false,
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

  /// Non-null only when [role] is `DEALER` and the backend found a linked
  /// Dealer record — see AccountService.getSummary's javadoc for why a
  /// DEALER role with no record is possible in principle, even if rare.
  final int? dealerId;
  final String? companyName;

  /// Raw enum name — currently always `SHOWROOM` (every business on the
  /// platform is an Avtosalon; the only admin-granted distinction is
  /// [dealerVerified]/official-representative status, not business type),
  /// same convention as [role].
  final String? businessType;
  final bool dealerVerified;

  bool get isDealer => dealerId != null;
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
