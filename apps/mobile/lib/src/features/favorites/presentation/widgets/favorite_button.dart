import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';

class FavoriteButton extends ConsumerWidget {
  const FavoriteButton({
    required this.listingId,
    this.galleryOverlay = false,
    super.key,
  });

  final int listingId;
  final bool galleryOverlay;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(favoritesControllerProvider);
    final favorite = controller.contains(listingId);
    final pending = controller.isPending(listingId);
    final label = favorite
        ? context.l10n.favoritesRemove
        : context.l10n.favoritesAdd;
    return Semantics(
      button: true,
      label: label,
      child: Material(
        color: galleryOverlay
            ? Colors.transparent
            : Theme.of(context).colorScheme.surface.withValues(alpha: 0.92),
        shape: const CircleBorder(),
        elevation: galleryOverlay ? 0 : 1,
        child: IconButton(
          tooltip: label,
          iconSize: galleryOverlay ? 16 : 14,
          // Material's default 48dp tap-target padding is disabled here —
          // at that size the button visually dominates a ~160px grid card.
          style: IconButton.styleFrom(
            minimumSize: galleryOverlay
                ? const Size.square(30)
                : const Size.square(26),
            padding: EdgeInsets.zero,
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
          onPressed: pending ? null : () => _toggle(context, controller),
          icon: pending
              ? const SizedBox.square(
                  dimension: 12,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Icon(
                  favorite ? Icons.favorite : Icons.favorite_border,
                  color: favorite
                      ? Theme.of(context).colorScheme.primary
                      : Theme.of(context).colorScheme.onSurface,
                ),
        ),
      ),
    );
  }

  Future<void> _toggle(
    BuildContext context,
    FavoritesController controller,
  ) async {
    final result = await controller.toggle(listingId);
    if (!context.mounted) return;
    switch (result) {
      case FavoriteToggleResult.authenticationRequired:
        await const OtpRoute().push<void>(context);
      case FavoriteToggleResult.rolledBack:
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(context.l10n.favoritesUpdateError)),
        );
      case FavoriteToggleResult.updated:
      case FavoriteToggleResult.busy:
        break;
    }
  }
}
