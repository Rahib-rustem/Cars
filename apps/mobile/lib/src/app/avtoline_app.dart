import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/application/notification_navigation_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_open_source.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';

class AvtolineApp extends ConsumerStatefulWidget {
  const AvtolineApp({super.key});

  @override
  ConsumerState<AvtolineApp> createState() => _AvtolineAppState();
}

class _AvtolineAppState extends ConsumerState<AvtolineApp>
    with WidgetsBindingObserver {
  NotificationNavigationCoordinator? _notificationNavigation;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    Future<void>.microtask(_restoreAndStartNotifications);
  }

  Future<void> _restoreAndStartNotifications() async {
    final session = ref.read(sessionControllerProvider);
    await session.restore();
    await ref.read(pushLifecycleCoordinatorProvider).start();
    final source = await FirebasePushOpenSource.create();
    if (!mounted || source == null) return;
    final coordinator = NotificationNavigationCoordinator(
      source: source,
      router: ref.read(appRouterProvider),
      session: session,
    );
    _notificationNavigation = coordinator;
    await coordinator.start();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      ref.read(sessionControllerProvider).resume();
    }
  }

  @override
  void dispose() {
    _notificationNavigation?.dispose();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final environment = ref.watch(appEnvironmentProvider);
    final router = ref.watch(appRouterProvider);

    return MaterialApp.router(
      debugShowCheckedModeBanner: !environment.isProduction,
      onGenerateTitle: (context) => AppLocalizations.of(context).appTitle,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.system,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      localeListResolutionCallback: _resolveLocale,
      routerConfig: router,
    );
  }

  Locale _resolveLocale(
    List<Locale>? preferredLocales,
    Iterable<Locale> supportedLocales,
  ) {
    for (final preferred in preferredLocales ?? const <Locale>[]) {
      for (final supported in supportedLocales) {
        if (preferred.languageCode == supported.languageCode) return supported;
      }
    }
    return const Locale('az');
  }
}
