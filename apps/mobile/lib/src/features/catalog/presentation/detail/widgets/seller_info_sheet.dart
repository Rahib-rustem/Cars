import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_avatar.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/whatsapp_icon.dart';

const _whatsAppGreen = Color(0xFF25D366);

/// Private seller's lightweight public profile (mirrors web's SellerInfoSheet.tsx) —
/// opened by tapping the identity row on the contact bar. Dealers don't need this: they
/// already have a full page at /avtosalonlar/{slug} (the dealer bar links straight there
/// instead of opening a sheet). No "send a message from the app" option here — Mesaj is
/// already a direct button on the contact bar itself, so it would just duplicate that
/// (istifadəçi: "User details də tətbiqdən mesaj göndər buttona ehtiyac yoxdur").
Future<void> showSellerInfoSheet(
  BuildContext context, {
  required String sellerName,
  String? location,
  DateTime? memberSince,
  int? activeListingCount,
  required VoidCallback onCall,
  required VoidCallback onWhatsApp,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (sheetContext) => _SellerInfoSheet(
      sellerName: sellerName,
      location: location,
      memberSince: memberSince,
      activeListingCount: activeListingCount,
      onCall: () {
        Navigator.pop(sheetContext);
        onCall();
      },
      onWhatsApp: () {
        Navigator.pop(sheetContext);
        onWhatsApp();
      },
    ),
  );
}

class _SellerInfoSheet extends StatelessWidget {
  const _SellerInfoSheet({
    required this.sellerName,
    required this.location,
    required this.memberSince,
    required this.activeListingCount,
    required this.onCall,
    required this.onWhatsApp,
  });

  final String sellerName;
  final String? location;
  final DateTime? memberSince;
  final int? activeListingCount;
  final VoidCallback onCall;
  final VoidCallback onWhatsApp;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final hasStats = memberSince != null || (activeListingCount ?? 0) > 0;
    return Container(
      margin: const EdgeInsets.all(AppSpacing.sm),
      padding: EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.md,
        MediaQuery.viewInsetsOf(context).bottom + AppSpacing.md,
      ),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(AppRadii.lg),
        boxShadow: const [
          BoxShadow(color: Colors.black26, blurRadius: 24, offset: Offset(0, 8)),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Container(
              width: 40,
              height: 4,
              margin: const EdgeInsets.only(bottom: AppSpacing.sm),
              decoration: BoxDecoration(
                color: colors.outlineVariant,
                borderRadius: BorderRadius.circular(AppRadii.pill),
              ),
            ),
          ),
          Text(
            context.l10n.detailSellerInfo,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: colors.onSurfaceVariant,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.4,
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              // AppColors.canvas (#F9FAFB), not surfaceContainerLowest —
              // the sheet's own background is colors.surface (white), and
              // surfaceContainerLowest resolves too close to white to read
              // as a distinct card. Matches web's bg-gray-50 exactly.
              color: AppColors.canvas,
              borderRadius: BorderRadius.circular(AppRadii.lg),
            ),
            child: Row(
              children: [
                SellerAvatar(name: sellerName, size: 56),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        sellerName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(
                          context,
                        ).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      if (location?.trim().isNotEmpty ?? false) ...[
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            Icon(
                              Icons.location_on_outlined,
                              size: 13,
                              color: colors.onSurfaceVariant,
                            ),
                            const SizedBox(width: 2),
                            Expanded(
                              child: Text(
                                location!.trim(),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.bodySmall
                                    ?.copyWith(color: colors.onSurfaceVariant),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
          if (hasStats) ...[
            const SizedBox(height: AppSpacing.xs),
            Row(
              children: [
                if (memberSince != null)
                  Expanded(
                    child: _StatTile(
                      label: context.l10n.detailSellerMemberSinceLabel,
                      value: context.l10n.detailSellerMemberSinceValue(
                        memberSince!.year.toString(),
                      ),
                    ),
                  ),
                if (memberSince != null && (activeListingCount ?? 0) > 0)
                  const SizedBox(width: AppSpacing.xs),
                if ((activeListingCount ?? 0) > 0)
                  Expanded(
                    child: _StatTile(
                      label: context.l10n.detailActiveListingsLabel,
                      value: context.l10n.detailActiveListingsValue(
                        activeListingCount!,
                      ),
                    ),
                  ),
              ],
            ),
          ],
          const SizedBox(height: AppSpacing.md),
          Text(
            context.l10n.detailChooseContactMethod,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: colors.onSurfaceVariant,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.4,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: onCall,
              icon: const Icon(Icons.call_outlined, size: 18),
              label: Text(context.l10n.detailCall),
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: onWhatsApp,
              style: FilledButton.styleFrom(
                backgroundColor: _whatsAppGreen,
                foregroundColor: Colors.white,
              ),
              icon: const WhatsAppIcon(size: 18, color: Colors.white),
              label: Text(context.l10n.detailWhatsappWrite),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(
        vertical: AppSpacing.sm,
        horizontal: AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        // AppColors.canvas, not surfaceContainerLowest — see the identity
        // card above for why.
        color: AppColors.canvas,
        borderRadius: BorderRadius.circular(AppRadii.md),
      ),
      alignment: Alignment.center,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: colors.onSurfaceVariant,
              letterSpacing: 0.3,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}
