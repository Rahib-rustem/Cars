import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:package_info_plus/package_info_plus.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/settings/app_settings_controller.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/settings/settings_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_preferences_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(appSettingsControllerProvider);
    final authed =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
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
            if (authed &&
                ref.watch(sessionControllerProvider.select((s) => s.user?.role)) ==
                    'DEALER') ...[
              const SizedBox(height: AppSpacing.xs),
              const _WeeklyReportCard(),
            ],
            const SizedBox(height: AppSpacing.lg),
            if (authed) ...[
              Card(
                child: ListTile(
                  key: const Key('teamInvitationsTile'),
                  leading: const Icon(Icons.group_add_outlined),
                  title: Text(context.l10n.teamMyInvitationsTitle),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => const TeamInvitationsRoute().push<void>(context),
                ),
              ),
              const SizedBox(height: AppSpacing.lg),
              _SectionLabel(context.l10n.settingsSecuritySection),
              const SizedBox(height: AppSpacing.xs),
              const _SecurityCard(),
              const SizedBox(height: AppSpacing.lg),
            ],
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
/// Dealer-only switch for the Monday weekly report — web's account
/// notification setting. Optimistic: flips at once, flips back with the
/// reason if the server refuses.
class _WeeklyReportCard extends ConsumerStatefulWidget {
  const _WeeklyReportCard();

  @override
  ConsumerState<_WeeklyReportCard> createState() => _WeeklyReportCardState();
}

class _WeeklyReportCardState extends ConsumerState<_WeeklyReportCard> {
  bool? _enabled;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    ref.read(notificationPreferencesRepositoryProvider).list().then((result) {
      if (!mounted) return;
      if (result case Success(value: final prefs)) {
        setState(() {
          _enabled = prefs
              .where((p) => p.category == NotificationPreferenceCategory.weeklyReport)
              .map((p) => p.enabled)
              .firstOrNull;
        });
      }
    });
  }

  Future<void> _toggle(bool next) async {
    final before = _enabled;
    setState(() {
      _enabled = next;
      _saving = true;
    });
    final result = await ref
        .read(notificationPreferencesRepositoryProvider)
        .set(NotificationPreferenceCategory.weeklyReport, enabled: next);
    if (!mounted) return;
    setState(() => _saving = false);
    if (result case Failure(failure: final failure)) {
      setState(() => _enabled = before);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.notificationPrefSaveFailed(failure.code))),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final enabled = _enabled;
    if (enabled == null) return const SizedBox.shrink();
    return Card(
      child: SwitchListTile(
        key: const Key('weeklyReportSwitch'),
        secondary: const Icon(Icons.insights_outlined),
        title: Text(context.l10n.notificationPrefWeeklyReport),
        subtitle: Text(context.l10n.notificationPrefWeeklyReportHint),
        value: enabled,
        onChanged: _saving ? null : _toggle,
      ),
    );
  }
}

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

/// Same action as the web profile's Security section: every session of the
/// account ends, on every device, this phone included.
class _SecurityCard extends ConsumerStatefulWidget {
  const _SecurityCard();

  @override
  ConsumerState<_SecurityCard> createState() => _SecurityCardState();
}

class _SecurityCardState extends ConsumerState<_SecurityCard> {
  bool _busy = false;
  AppFailure? _failure;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(l10n.settingsLogoutAllDescription),
            if (_failure case final failure?) ...[
              const SizedBox(height: AppSpacing.sm),
              Text(
                failure is NetworkFailure
                    ? l10n.settingsLogoutAllNetworkError
                    : l10n.settingsLogoutAllError(failure.code),
                key: const Key('settings-logout-all-error'),
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ],
            const SizedBox(height: AppSpacing.sm),
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: OutlinedButton.icon(
                key: const Key('settings-logout-all'),
                onPressed: _busy ? null : _logoutAll,
                icon: _busy
                    ? const SizedBox.square(
                        dimension: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.devices_other_outlined),
                label: Text(l10n.settingsLogoutAll),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _logoutAll() async {
    final l10n = context.l10n;
    final accepted = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.settingsLogoutAllConfirmTitle),
        content: Text(l10n.settingsLogoutAllConfirmMessage),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l10n.authDismiss),
          ),
          FilledButton(
            key: const Key('settings-logout-all-confirm'),
            onPressed: () => Navigator.pop(context, true),
            child: Text(l10n.settingsLogoutAll),
          ),
        ],
      ),
    );
    if (accepted != true || !mounted) return;
    setState(() {
      _busy = true;
      _failure = null;
    });
    final failure = await ref.read(sessionControllerProvider).logoutAll();
    if (!mounted) return;
    if (failure != null) {
      // still signed in everywhere — say why so the user can retry
      setState(() {
        _busy = false;
        _failure = failure;
      });
      return;
    }
    final messenger = ScaffoldMessenger.of(context);
    Navigator.of(context).maybePop();
    messenger.showSnackBar(SnackBar(content: Text(l10n.settingsLogoutAllDone)));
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
