final class AuthUser {
  const AuthUser({required this.id, required this.phone, this.role});

  final int id;
  final String phone;
  final String? role;
}
