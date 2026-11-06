import 'package:avtoline_mobile/src/core/result/result.dart';

/// The notification categories a user may switch off — backend
/// `NotificationPreferenceService.CONFIGURABLE`. Today only the dealer's
/// weekly report.
enum NotificationPreferenceCategory { weeklyReport }

final class NotificationPreference {
  const NotificationPreference({required this.category, required this.enabled});

  final NotificationPreferenceCategory category;
  final bool enabled;
}

abstract interface class NotificationPreferencesRepository {
  /// Only the switches this user's role has (none for a buyer).
  Future<Result<List<NotificationPreference>>> list();

  Future<Result<NotificationPreference>> set(
    NotificationPreferenceCategory category, {
    required bool enabled,
  });
}
