import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_unread_badge_controller.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  /// Lets widget tests find the quick-actions grid without depending on
  /// its internal Column/Row layout (there's no single GridView anymore —
  /// tiles pair up two-to-a-row so an odd one out spans the full row
  /// instead of leaving a blank cell beside it).
  static const actionGridKey = Key('home-action-grid');

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionControllerProvider);
    final authed = session.status == SessionStatus.authenticated;
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.appTitle),
        actions: [
          // The phone number already has a home for itself in Profile —
          // repeating it here next to the bell was redundant.
          if (authed) const _NotificationBell(),
        ],
      ),
      // A tall phone leaves this screen's own content (headline + one hero
      // + a handful of tiles) far short of the viewport — top-anchored in
      // a plain scroll view, that read as a big dead gap under the last
      // card instead of deliberate breathing room. LayoutBuilder +
      // minHeight + IntrinsicHeight lets a Spacer push the footer link
      // down to the bottom of the viewport when there's slack, while
      // still scrolling normally if content ever grows past it
      // (istifadəçi: "aşağı hissə boşdur", 2026-09-07).
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            child: ConstrainedBox(
              constraints: BoxConstraints(minHeight: constraints.maxHeight),
              child: IntrinsicHeight(
                child: Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(
                      maxWidth: AppSizes.contentMaxWidth,
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(AppSpacing.lg),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            context.l10n.homeHeadline,
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          const SizedBox(height: AppSpacing.sm),
                          Text(
                            context.l10n.homeDescription,
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.bodyLarge,
                          ),
                          const SizedBox(height: AppSpacing.lg),
                          // One hero CTA (the core "browse cars" action) + a
                          // grid of everything else — a stack of same-weight
                          // full-width buttons made every action look
                          // equally important, when one of them clearly
                          // isn't (2026-09-05, istifadəçi: "grid formada
                          // daha cool, daha müasir formada düzəldək").
                          _HeroAction(
                            icon: Icons.directions_car_rounded,
                            title: context.l10n.browseListings,
                            subtitle: context.l10n.homeBrowseHint,
                            onTap: () => const CatalogRoute().go(context),
                          ),
                          const SizedBox(height: AppSpacing.md),
                          _ActionTileGrid(
                            key: HomeScreen.actionGridKey,
                            tiles: [
                              _ActionTile(
                                icon: Icons.add_circle_outline,
                                label: context.l10n.listingCreateTitle,
                                tone: _ActionTone.amber,
                                onTap: () => const CreateListingRoute()
                                    .push<void>(context),
                              ),
                              _ActionTile(
                                icon: Icons.storefront_outlined,
                                label: context.l10n.autoServicesTitle,
                                tone: _ActionTone.violet,
                                onTap: () => const DealerDirectoryRoute()
                                    .push<void>(context),
                              ),
                              if (authed) ...[
                                _ActionTile(
                                  icon: Icons.receipt_long_outlined,
                                  label: context.l10n.managedListingsTitle,
                                  tone: _ActionTone.emerald,
                                  onTap: () => const ManagedListingsRoute()
                                      .push<void>(context),
                                ),
                                _ActionTile(
                                  icon: Icons.person_outline,
                                  label: context.l10n.profileTitle,
                                  tone: _ActionTone.sky,
                                  onTap: () =>
                                      const ProfileRoute().push<void>(context),
                                ),
                                _ActionTile(
                                  icon: Icons.settings_outlined,
                                  label: context.l10n.settingsTitle,
                                  tone: _ActionTone.rose,
                                  onTap: () => const SettingsRoute()
                                      .push<void>(context),
                                ),
                              ] else if (session.status ==
                                  SessionStatus.restoring) ...[
                                const _ActionTileSkeleton(),
                              ] else ...[
                                _ActionTile(
                                  icon: Icons.login,
                                  label: context.l10n.authSignIn,
                                  tone: _ActionTone.sky,
                                  onTap: () =>
                                      const OtpRoute().push<void>(context),
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: AppSpacing.md),
                          // Only actually stretches on a tall/short-content
                          // screen — IntrinsicHeight above gives this Column
                          // real, bounded height to expand into instead of
                          // the unbounded height a plain scroll view would
                          // pass down.
                          const Spacer(),
                          const SizedBox(height: AppSpacing.md),
                          Center(
                            child: TextButton.icon(
                              onPressed: () =>
                                  const LegalRoute().push<void>(context),
                              icon: const Icon(
                                Icons.privacy_tip_outlined,
                                size: 18,
                              ),
                              label: Text(context.l10n.legalTitle),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NotificationBell extends ConsumerWidget {
  const _NotificationBell();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final badge = ref.watch(notificationsUnreadBadgeControllerProvider);
    final icon = const Icon(Icons.notifications_outlined);
    // A numeric count badge next to the bell looked cluttered, so any
    // unread state — counted or not — renders as a plain dot for now.
    final bell = switch (badge.mode) {
      NotificationsBadgeMode.none => icon,
      NotificationsBadgeMode.dot ||
      NotificationsBadgeMode.count => Badge(child: icon),
    };
    return IconButton(
      tooltip: context.l10n.notificationsListTitle,
      icon: bell,
      onPressed: () => const NotificationsRoute().push<void>(context),
    );
  }
}

/// The one action every visitor actually came here for — full-width,
/// brand-colored, visually ahead of everything in the grid below it.
class _HeroAction extends StatelessWidget {
  const _HeroAction({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: AppColors.brand,
    borderRadius: BorderRadius.circular(AppRadii.lg),
    child: InkWell(
      borderRadius: BorderRadius.circular(AppRadii.lg),
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppRadii.lg),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [AppColors.brand, AppColors.brandDark],
          ),
          boxShadow: AppShadows.card,
        ),
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Row(
          children: [
            Container(
              width: 52,
              height: 52,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.18),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: Colors.white, size: 28),
            ),
            const SizedBox(width: AppSpacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Colors.white.withValues(alpha: 0.85),
                    ),
                  ),
                ],
              ),
            ),
            const Icon(Icons.arrow_forward_rounded, color: Colors.white),
          ],
        ),
      ),
    ),
  );
}

/// A soft, name-of-the-tone accent per action — not one flat color repeated
/// four times, which read as a single gray block rather than a set of
/// distinct shortcuts.
enum _ActionTone { amber, violet, emerald, sky, rose }

({Color background, Color foreground}) _toneColors(_ActionTone tone) =>
    switch (tone) {
      _ActionTone.amber => (
        background: const Color(0xFFFEF3C7),
        foreground: const Color(0xFFB45309),
      ),
      _ActionTone.violet => (
        background: const Color(0xFFEDE9FE),
        foreground: const Color(0xFF6D28D9),
      ),
      _ActionTone.emerald => (
        background: const Color(0xFFD1FAE5),
        foreground: const Color(0xFF047857),
      ),
      _ActionTone.sky => (
        background: const Color(0xFFE0F2FE),
        foreground: const Color(0xFF0369A1),
      ),
      _ActionTone.rose => (
        background: const Color(0xFFFFE4E6),
        foreground: const Color(0xFFBE123C),
      ),
    };

class _ActionTile extends StatelessWidget {
  const _ActionTile({
    required this.icon,
    required this.label,
    required this.tone,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final _ActionTone tone;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = _toneColors(tone);
    return Material(
      color: colors.background,
      borderRadius: BorderRadius.circular(AppRadii.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.lg),
        onTap: onTap,
        splashColor: colors.foreground.withValues(alpha: 0.12),
        highlightColor: colors.foreground.withValues(alpha: 0.06),
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.sm,
          ),
          child: Row(
            children: [
              Container(
                width: 40,
                height: 40,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: colors.foreground,
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: Colors.white, size: 20),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Text(
                  label,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: colors.foreground,
                  ),
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                color: colors.foreground.withValues(alpha: 0.55),
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Pairs tiles two to a row so every row reads as a deliberate set instead
/// of a rigid grid — an odd tile out (an odd total, or the guest/loading
/// slot swapping in a single tile) spans the full row on its own rather
/// than leaving a blank cell beside it (2026-09-05, istifadəçi: "creaticv
/// formada etməlliyik... ən ideal bir dizain olsun").
class _ActionTileGrid extends StatelessWidget {
  const _ActionTileGrid({super.key, required this.tiles});

  final List<Widget> tiles;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (var i = 0; i < tiles.length; i += 2)
        Padding(
          padding: EdgeInsets.only(
            bottom: i + 2 < tiles.length ? AppSpacing.sm : 0,
          ),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: i + 1 < tiles.length
                  ? [
                      Expanded(child: tiles[i]),
                      const SizedBox(width: AppSpacing.sm),
                      Expanded(child: tiles[i + 1]),
                    ]
                  : [Expanded(child: tiles[i])],
            ),
          ),
        ),
    ],
  );
}

class _ActionTileSkeleton extends StatelessWidget {
  const _ActionTileSkeleton();

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      borderRadius: BorderRadius.circular(AppRadii.lg),
    ),
    child: const Padding(
      padding: EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.sm,
      ),
      child: Row(
        children: [
          SizedBox(
            width: 40,
            height: 40,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
        ],
      ),
    ),
  );
}
