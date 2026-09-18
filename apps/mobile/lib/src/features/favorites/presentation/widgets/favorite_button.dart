import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';

class FavoriteButton extends ConsumerWidget {
  const FavoriteButton({required this.listingId, super.key});

  final int listingId;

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
      // Flat, no chip/shadow — matches web's FavoriteButton (default variant):
      // on the detail screen the outer _GalleryActionSurface already supplies
      // the white circle chip (on the photo), and on a listing card this now
      // sits in the card's own white content area, not overlaid on the
      // image, where a white-on-white circle read as pure visual noise.
      child: Material(
        color: Colors.transparent,
        shape: const CircleBorder(),
        child: IconButton(
          tooltip: label,
          iconSize: 14,
          // Material's default 48dp tap-target padding is disabled here —
          // at that size the button visually dominates a ~160px grid card.
          style: IconButton.styleFrom(
            minimumSize: const Size.square(26),
            padding: EdgeInsets.zero,
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
          onPressed: pending ? null : () => _toggle(context, ref),
          icon: pending
              ? const SizedBox.square(
                  dimension: 12,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Icon(
                  favorite ? Icons.bookmark : Icons.bookmark_border,
                  color: favorite
                      ? Theme.of(context).colorScheme.primary
                      : Theme.of(context).colorScheme.onSurface,
                ),
        ),
      ),
    );
  }

  Future<void> _toggle(BuildContext context, WidgetRef ref) async {
    final result = await ref.read(favoritesControllerProvider).toggle(listingId);
    if (!context.mounted) return;
    switch (result) {
      case FavoriteToggleResult.authenticationRequired:
        await const OtpRoute().push<void>(context);
        if (!context.mounted) return;
        // Same "finish the action the user actually asked for" pattern as
        // InquiryStartButton: a fresh, authenticated FavoritesController is
        // rebuilt by Riverpod once the session changes (see
        // favoritesControllerProvider watching sessionControllerProvider),
        // so re-reading the provider here and retrying once actually saves
        // the listing instead of leaving the tap silently unfinished after
        // a successful login. If the user backed out without logging in,
        // this just returns authenticationRequired again — a harmless no-op.
        final retry = await ref
            .read(favoritesControllerProvider)
            .toggle(listingId);
        if (context.mounted && retry == FavoriteToggleResult.rolledBack) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(context.l10n.favoritesUpdateError)),
          );
        }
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
