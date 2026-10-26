import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';

/// Everything that used to live on its own Home landing page (Elan
/// yerləşdir, Salonlar, the authenticated Elanlarım/Profil/Tənzimləmələr
/// set, Daxil ol for a guest, Məxfilik/hüquqi) — Home itself now shows the
/// catalog feed directly (istifadəçi: "home-da elanlar görünsün, çünki
/// elanları görmək üçün gərək home-dan elanlar klikləsin user"), so these
/// secondary destinations moved into a menu reached from the hamburger icon
/// (istifadəçi: "ən solda menu iconu əlavə et və home-da olanları ora
/// keçir").
class MainDrawer extends ConsumerWidget {
  const MainDrawer({this.onClose, super.key});

  static const drawerKey = Key('main-drawer');

  /// Closes the overlay that's hosting this drawer (CatalogScreen's own
  /// Stack, not Scaffold.drawer — see catalog_screen.dart) before
  /// navigating to a tile's destination. Was `Navigator.of(context).pop()`
  /// back when this rode inside Scaffold.drawer, which registers its open
  /// state as a local history entry that pop() closes for free; a
  /// hand-rolled overlay has no such entry, so popping here would instead
  /// pop the real screen underneath.
  final VoidCallback? onClose;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionControllerProvider);
    final authed = session.status == SessionStatus.authenticated;

    void go(void Function() push) {
      onClose?.call();
      push();
    }

    // Material, not Drawer — Drawer clamps to its own fixed 304px width
    // regardless of the box its parent gives it, which would leave a gap
    // inside catalog_screen.dart's 320px sliding panel. Material fills
    // whatever it's given and still provides the same elevation/shadow.
    return Material(
      key: drawerKey,
      color: Theme.of(context).colorScheme.surface,
      elevation: 16,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.lg,
                AppSpacing.lg,
                AppSpacing.lg,
                AppSpacing.sm,
              ),
              child: Text(
                context.l10n.appTitle,
                style: Theme.of(
                  context,
                ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
              ),
            ),
            _DrawerTile(
              icon: Icons.add_circle_outline,
              label: context.l10n.listingCreateTitle,
              tone: _DrawerTone.amber,
              onTap: () =>
                  go(() => const CreateListingRoute().push<void>(context)),
            ),
            _DrawerTile(
              icon: Icons.storefront_outlined,
              label: context.l10n.autoServicesTitle,
              tone: _DrawerTone.violet,
              onTap: () =>
                  go(() => const DealerDirectoryRoute().push<void>(context)),
            ),
            if (authed) ...[
              _DrawerTile(
                icon: Icons.receipt_long_outlined,
                label: context.l10n.managedListingsTitle,
                tone: _DrawerTone.emerald,
                onTap: () =>
                    go(() => const ManagedListingsRoute().push<void>(context)),
              ),
              _DrawerTile(
                icon: Icons.person_outline,
                label: context.l10n.profileTitle,
                tone: _DrawerTone.sky,
                onTap: () => go(() => const ProfileRoute().push<void>(context)),
              ),
              _DrawerTile(
                icon: Icons.settings_outlined,
                label: context.l10n.settingsTitle,
                tone: _DrawerTone.rose,
                onTap: () =>
                    go(() => const SettingsRoute().push<void>(context)),
              ),
            ] else if (session.status == SessionStatus.restoring)
              const Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: AppSpacing.md,
                  vertical: AppSpacing.sm,
                ),
                child: _DrawerTileSkeleton(),
              )
            else
              _DrawerTile(
                icon: Icons.login,
                label: context.l10n.authSignIn,
                tone: _DrawerTone.sky,
                onTap: () => go(() => const OtpRoute().push<void>(context)),
              ),
            const Spacer(),
            const Divider(height: 1),
            ListTile(
              key: const Key('drawer-help'),
              leading: const Icon(Icons.help_outline),
              title: Text(context.l10n.helpTitle),
              onTap: () => go(() => const HelpRoute().push<void>(context)),
            ),
            ListTile(
              leading: const Icon(Icons.privacy_tip_outlined),
              title: Text(context.l10n.legalTitle),
              onTap: () => go(() => const LegalRoute().push<void>(context)),
            ),
            const SizedBox(height: AppSpacing.sm),
          ],
        ),
      ),
    );
  }
}

/// A soft, name-of-the-tone accent per destination — matches the color
/// system the old Home action grid used, ported here unchanged.
enum _DrawerTone { amber, violet, emerald, sky, rose }

({Color background, Color foreground}) _toneColors(_DrawerTone tone) =>
    switch (tone) {
      _DrawerTone.amber => (
        background: const Color(0xFFFEF3C7),
        foreground: const Color(0xFFB45309),
      ),
      _DrawerTone.violet => (
        background: const Color(0xFFEDE9FE),
        foreground: const Color(0xFF6D28D9),
      ),
      _DrawerTone.emerald => (
        background: const Color(0xFFD1FAE5),
        foreground: const Color(0xFF047857),
      ),
      _DrawerTone.sky => (
        background: const Color(0xFFE0F2FE),
        foreground: const Color(0xFF0369A1),
      ),
      _DrawerTone.rose => (
        background: const Color(0xFFFFE4E6),
        foreground: const Color(0xFFBE123C),
      ),
    };

class _DrawerTile extends StatelessWidget {
  const _DrawerTile({
    required this.icon,
    required this.label,
    required this.tone,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final _DrawerTone tone;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = _toneColors(tone);
    return ListTile(
      leading: Container(
        width: 36,
        height: 36,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: colors.foreground,
          shape: BoxShape.circle,
        ),
        child: Icon(icon, color: Colors.white, size: 18),
      ),
      title: Text(
        label,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
          fontWeight: FontWeight.w700,
          color: colors.foreground,
        ),
      ),
      onTap: onTap,
    );
  }
}

class _DrawerTileSkeleton extends StatelessWidget {
  const _DrawerTileSkeleton();

  @override
  Widget build(BuildContext context) => Row(
    children: [
      SizedBox(
        width: 36,
        height: 36,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            shape: BoxShape.circle,
          ),
          child: const Padding(
            padding: EdgeInsets.all(8),
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
        ),
      ),
    ],
  );
}
