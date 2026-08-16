import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';

/// `count`: unread and never acknowledged — nag with the exact number.
/// `dot`: still unread, but the user has already opened Sorğular once
/// since these arrived — a quiet reminder, not a number, until they're
/// fully caught up.
/// `none`: nothing unread.
enum UnreadBadgeMode { none, count, dot }

/// Drives the Sorğular tab's badge — mirrors a pattern common in chat apps
/// (a fresh unread count nags with a number; once acknowledged by opening
/// the inbox, it quiets to a plain dot until everything is read).
final class UnreadBadgeController extends ChangeNotifier {
  UnreadBadgeController(this._repository);

  final InquiriesRepository _repository;

  int count = 0;
  bool _acknowledged = false;

  UnreadBadgeMode get mode {
    if (count <= 0) return UnreadBadgeMode.none;
    return _acknowledged ? UnreadBadgeMode.dot : UnreadBadgeMode.count;
  }

  Future<void> refresh() async {
    final result = await _repository.getUnreadCount();
    if (result case Success(value: final next)) {
      // A newly-arrived unread message re-earns the exact-number nag, even
      // if the inbox was acknowledged before it arrived.
      if (next > count) _acknowledged = false;
      count = next;
      notifyListeners();
    }
  }

  /// Call when the user opens the Sorğular tab/screen.
  void acknowledge() {
    if (count > 0 && !_acknowledged) {
      _acknowledged = true;
      notifyListeners();
    }
  }
}
