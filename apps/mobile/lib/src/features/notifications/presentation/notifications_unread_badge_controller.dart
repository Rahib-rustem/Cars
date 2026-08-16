import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';

/// `count`: unread and never acknowledged — nag with the exact number.
/// `dot`: still unread, but the user has already opened the notification
/// list once since these arrived — a quiet reminder, not a number, until
/// they're fully caught up.
/// `none`: nothing unread.
enum NotificationsBadgeMode { none, count, dot }

/// Drives the notification bell's badge — same count→dot→none state
/// machine as inquiries' UnreadBadgeController, kept as its own copy since
/// the two features track unrelated unread counts.
final class NotificationsUnreadBadgeController extends ChangeNotifier {
  NotificationsUnreadBadgeController(this._repository);

  final NotificationsRepository _repository;

  int count = 0;
  bool _acknowledged = false;

  NotificationsBadgeMode get mode {
    if (count <= 0) return NotificationsBadgeMode.none;
    return _acknowledged
        ? NotificationsBadgeMode.dot
        : NotificationsBadgeMode.count;
  }

  Future<void> refresh() async {
    final result = await _repository.getUnreadCount();
    if (result case Success(value: final next)) {
      // A newly-arrived unread notification re-earns the exact-number nag,
      // even if the list was acknowledged before it arrived.
      if (next > count) _acknowledged = false;
      count = next;
      notifyListeners();
    }
  }

  /// Call when the user opens the notification list.
  void acknowledge() {
    if (count > 0 && !_acknowledged) {
      _acknowledged = true;
      notifyListeners();
    }
  }
}
