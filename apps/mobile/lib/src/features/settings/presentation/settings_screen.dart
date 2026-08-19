import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:package_info_plus/package_info_plus.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/settings/app_settings_controller.dart';
import 'package:avtoline_mobile/src/core/settings/settings_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(appSettingsControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.settingsTitle)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            _SectionLabel(context.l10n.settingsLanguageSection),
            const SizedBox(height: AppSpacing.xs),
            _LanguageCard(settings: settings),
            const SizedBox(height: AppSpacing.lg),
            _SectionLabel(context.l10n.settingsThemeSection),
            const SizedBox(height: AppSpacing.xs),
            _ThemeCard(settings: settings),
            const SizedBox(height: AppSpacing.lg),
            _SectionLabel(context.l10n.notificationsListTitle),
            const SizedBox(height: AppSpacing.xs),
            const _NotificationsCard(),
            const SizedBox(height: AppSpacing.lg),
            const _AppVersionFooter(),
          ],
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.label);
  final String label;

  @override
  Widget build(BuildContext context) =>
      Text(label, style: Theme.of(context).textTheme.titleSmall);
}

/// Native glossonyms (Azərbaycanca/English/Русский), not translated per the
/// current UI language — a reader who can't read the current language still
/// needs to recognize their own to switch to it.
class _LanguageCard extends StatelessWidget {
  const _LanguageCard({required this.settings});
  final AppSettingsController settings;

  static const _options = [
    (Locale('az'), 'Azərbaycanca'),
    (Locale('en'), 'English'),
    (Locale('ru'), 'Русский'),
  ];

  @override
  Widget build(BuildContext context) {
    final current = settings.localeOverride ?? Localizations.localeOf(context);
    return Card(
      child: RadioGroup<String>(
        groupValue: current.languageCode,
        onChanged: (code) {
          final match = _options.where((o) => o.$1.languageCode == code);
          if (match.isNotEmpty) settings.setLocale(match.first.$1);
        },
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final (locale, label) in _options)
              RadioListTile<String>(
                title: Text(label),
                value: locale.languageCode,
              ),
          ],
        ),
      ),
    );
  }
}

class _ThemeCard extends StatelessWidget {
  const _ThemeCard({required this.settings});
  final AppSettingsController settings;

  @override
  Widget build(BuildContext context) {
    final options = [
      (ThemeMode.system, context.l10n.settingsThemeSystem),
      (ThemeMode.light, context.l10n.settingsThemeLight),
      (ThemeMode.dark, context.l10n.settingsThemeDark),
    ];
    return Card(
      child: RadioGroup<ThemeMode>(
        groupValue: settings.themeMode,
        onChanged: (mode) {
          if (mode != null) settings.setThemeMode(mode);
        },
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final (mode, label) in options)
              RadioListTile<ThemeMode>(title: Text(label), value: mode),
          ],
        ),
      ),
    );
  }
}

/// Same three-state branching as the home screen's quick-action tile
/// (not-yet-asked / authorized / denied) — relocated here as a settings row
/// instead of a home-grid tile, same underlying PushLifecycleCoordinator.
class _NotificationsCard extends ConsumerWidget {
  const _NotificationsCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final coordinator = ref.watch(pushLifecycleCoordinatorProvider);
    return Card(
      child: ValueListenableBuilder<PushPermission?>(
        valueListenable: coordinator.status,
        builder: (context, permission, _) => switch (permission) {
          PushPermission.authorized || PushPermission.provisional => ListTile(
            leading: const Icon(Icons.notifications_active_outlined),
            title: Text(context.l10n.notificationsEnabled),
          ),
          PushPermission.denied => ListTile(
            leading: const Icon(Icons.notifications_off_outlined),
            title: Text(context.l10n.notificationsOpenSettings),
            subtitle: Text(context.l10n.notificationsDenied),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => ref.read(appSettingsLauncherProvider).open(),
          ),
          PushPermission.notDetermined || null => ListTile(
            leading: const Icon(Icons.notifications_outlined),
            title: Text(context.l10n.notificationsEnable),
            trailing: const Icon(Icons.chevron_right),
            onTap: coordinator.enable,
          ),
        },
      ),
    );
  }
}

class _AppVersionFooter extends StatelessWidget {
  const _AppVersionFooter();

  @override
  Widget build(BuildContext context) => FutureBuilder<PackageInfo>(
    future: PackageInfo.fromPlatform(),
    builder: (context, snapshot) {
      final info = snapshot.data;
      if (info == null) return const SizedBox.shrink();
      return Center(
        child: Text(
          '${context.l10n.settingsAppVersion} ${info.version} (${info.buildNumber})',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      );
    },
  );
}
