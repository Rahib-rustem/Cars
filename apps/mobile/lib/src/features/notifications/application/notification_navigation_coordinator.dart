import 'dart:async';

import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_open_source.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_destination.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_route_resolver.dart';

final class NotificationNavigationCoordinator {
  NotificationNavigationCoordinator({
    required PushOpenSource source,
    required GoRouter router,
    required SessionController session,
    NotificationRouteResolver resolver = const NotificationRouteResolver(),
  }) : this._(source, router, session, resolver);

  NotificationNavigationCoordinator._(
    this._source,
    this._router,
    this._session,
    this._resolver,
  );

  final PushOpenSource _source;
  final GoRouter _router;
  final SessionController _session;
  final NotificationRouteResolver _resolver;
  StreamSubscription<Map<String, dynamic>>? _subscription;
  bool _handling = false;

  Future<void> start() async {
    if (_subscription != null) return;
    _subscription = _source.opened.listen(_handle);
    final initial = await _source.initialData();
    if (initial != null) await _handle(initial);
  }

  Future<void> _handle(Map<String, dynamic> data) async {
    if (_handling) return;
    final destination = _resolver.resolve(data);
    if (destination == null) return;
    _handling = true;
    try {
      if (destination.requiresAuthentication &&
          _session.status != SessionStatus.authenticated) {
        await _router.push<void>(const OtpRoute().location);
        if (_session.status != SessionStatus.authenticated) return;
      }
      switch (destination) {
        case ListingNotificationDestination(:final listingId):
          _router.go(CatalogDetailRoute(listingId: listingId).location);
        case InquiryNotificationDestination(:final inquiryId):
          _router.go(InquiryDetailRoute(inquiryId: inquiryId).location);
        case ManagedListingsNotificationDestination():
          _router.go(const ManagedListingsRoute().location);
        case ProfileNotificationDestination():
          _router.go(const ProfileRoute().location);
        case DashboardNotificationDestination():
          _router.go(const DashboardRoute().location);
        case TeamInvitationsNotificationDestination():
          _router.go(const TeamInvitationsRoute().location);
      }
    } finally {
      _handling = false;
    }
  }

  Future<void> dispose() async => _subscription?.cancel();
}
