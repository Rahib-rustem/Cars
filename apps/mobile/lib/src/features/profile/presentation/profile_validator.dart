final class ProfileValidator {
  const ProfileValidator();

  static final RegExp _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  String? name(String value) {
    if (value.trim().length > 80) return 'profile.name_too_long';
    return null;
  }

  String? email(String value) {
    final normalized = value.trim();
    if (normalized.isEmpty) return null;
    if (normalized.length > 255 || !_email.hasMatch(normalized)) {
      return 'validation.email';
    }
    return null;
  }
}
