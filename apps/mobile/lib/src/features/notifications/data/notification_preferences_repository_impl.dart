import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_preferences_repository.dart';

final class NotificationPreferencesRepositoryImpl
    implements NotificationPreferencesRepository {
  const NotificationPreferencesRepositoryImpl(this._api, this._failureMapper);

  final MobileNotificationsApi _api;
  final FailureMapper _failureMapper;

  static const _codes = {
    NotificationPreferenceCategory.weeklyReport: 'WEEKLY_REPORT',
  };

  @override
  Future<Result<List<NotificationPreference>>> list() async {
    try {
      final data = (await _api.getPreferences()).data ?? const <Preference>[];
      return Success([
        for (final p in data)
          if (_category(p.category?.value) case final category?)
            NotificationPreference(category: category, enabled: p.enabled ?? true),
      ]);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<NotificationPreference>> set(
    NotificationPreferenceCategory category, {
    required bool enabled,
  }) async {
    try {
      final data = (await _api.updatePreference(
        category: _codes[category]!,
        updateNotificationPreferenceRequest:
            UpdateNotificationPreferenceRequest(enabled: enabled),
      ))
          .data;
      return Success(
        NotificationPreference(category: category, enabled: data?.enabled ?? enabled),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  /// Categories this app version does not know are skipped, not shown.
  NotificationPreferenceCategory? _category(String? code) => _codes.entries
      .where((e) => e.value == code)
      .map((e) => e.key)
      .firstOrNull;
}
