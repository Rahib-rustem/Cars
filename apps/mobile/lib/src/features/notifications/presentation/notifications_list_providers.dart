import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notifications_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notifications_repository_impl.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_unread_badge_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notification_preferences_repository_impl.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_preferences_repository.dart';

final notificationsApiProvider = Provider<MobileNotificationsApi>(
  (ref) => MobileNotificationsApi(ref.watch(dioProvider)),
);

final notificationPreferencesRepositoryProvider =
    Provider<NotificationPreferencesRepository>(
      (ref) => NotificationPreferencesRepositoryImpl(
        ref.watch(notificationsApiProvider),
        const FailureMapper(),
      ),
    );

final notificationsRemoteDataSourceProvider =
    Provider<NotificationsRemoteDataSource>(
      (ref) =>
          ApiNotificationsRemoteDataSource(ref.watch(notificationsApiProvider)),
    );

final notificationsRepositoryProvider = Provider<NotificationsRepository>(
  (ref) => NotificationsRepositoryImpl(
    ref.watch(notificationsRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);

/// Rebuilt (fresh count, un-acknowledged) whenever the session's auth status
/// changes — same rationale as inquiries' unreadBadgeControllerProvider: a
/// logout/login never leaks the previous account's badge state.
final notificationsUnreadBadgeControllerProvider =
    ChangeNotifierProvider<NotificationsUnreadBadgeController>((ref) {
      final authenticated =
          ref.watch(sessionControllerProvider).status ==
          SessionStatus.authenticated;
      final controller = NotificationsUnreadBadgeController(
        ref.watch(notificationsRepositoryProvider),
      );
      if (authenticated) controller.refresh();
      return controller;
    });
