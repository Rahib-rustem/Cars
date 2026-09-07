import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';

/// A big, legible hero cover banner with the logo overlapping its bottom
/// edge — the standard business-page layout (Facebook/LinkedIn company
/// pages) instead of a row of thumbnails so small the cover photo was
/// unrecognizable. Extra cover photos (beyond the primary one shown in the
/// banner) sit in a smaller row underneath. Shared by the salon profile and
/// business application forms — same picker, same limits, same look.
class CoverAndLogoPicker extends StatelessWidget {
  const CoverAndLogoPicker({
    super.key,
    required this.coverUrls,
    required this.logoUrl,
    required this.uploadingCover,
    required this.uploadingLogo,
    required this.enabled,
    required this.maxCovers,
    required this.onAddCover,
    required this.onRemoveCover,
    required this.onPickLogo,
    required this.onRemoveLogo,
  });

  static const _logoDiameter = 96.0;
  static const _secondaryDimension = 72.0;

  final List<String> coverUrls;
  final String? logoUrl;
  final bool uploadingCover;
  final bool uploadingLogo;
  final bool enabled;
  final int maxCovers;
  final VoidCallback onAddCover;
  final ValueChanged<String> onRemoveCover;
  final VoidCallback onPickLogo;
  final VoidCallback onRemoveLogo;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final primaryCover = coverUrls.isNotEmpty ? coverUrls.first : null;
    final secondaryCovers = coverUrls.length > 1
        ? coverUrls.sublist(1)
        : const <String>[];
    final canAddMore = enabled && coverUrls.length < maxCovers;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          context.l10n.salonCoverPhotos,
          style: Theme.of(context).textTheme.titleSmall,
        ),
        const SizedBox(height: AppSpacing.xs),
        Stack(
          clipBehavior: Clip.none,
          children: [
            AspectRatio(
              aspectRatio: 16 / 9,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(AppRadii.lg),
                child: Material(
                  color: colors.surfaceContainerHighest,
                  child: InkWell(
                    onTap: enabled && !uploadingCover && primaryCover == null
                        ? onAddCover
                        : null,
                    child: primaryCover == null
                        ? Center(
                            child: uploadingCover
                                ? const CircularProgressIndicator(
                                    strokeWidth: 2,
                                  )
                                : Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(
                                        Icons.add_photo_alternate_outlined,
                                        color: colors.onSurfaceVariant,
                                        size: 32,
                                      ),
                                      const SizedBox(height: AppSpacing.xs),
                                      Text(
                                        context.l10n.salonAddCoverPhoto,
                                        style: TextStyle(
                                          color: colors.onSurfaceVariant,
                                        ),
                                      ),
                                    ],
                                  ),
                          )
                        : Stack(
                            fit: StackFit.expand,
                            children: [
                              Opacity(
                                opacity: uploadingCover ? 0.4 : 1,
                                child: AppNetworkImage(
                                  url: primaryCover,
                                  memoryWidth: 800,
                                ),
                              ),
                              if (uploadingCover)
                                const Center(
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                ),
                            ],
                          ),
                  ),
                ),
              ),
            ),
            if (enabled && primaryCover != null && !uploadingCover)
              Positioned(
                top: AppSpacing.sm,
                right: AppSpacing.sm,
                child: _CircleIconButton(
                  icon: Icons.close,
                  background: colors.error,
                  foreground: colors.onError,
                  onTap: () => onRemoveCover(primaryCover),
                  tooltip: context.l10n.salonRemove,
                ),
              ),
            Positioned(
              left: AppSpacing.md,
              bottom: -_logoDiameter / 2,
              child: _LogoAvatar(
                logoUrl: logoUrl,
                uploading: uploadingLogo,
                enabled: enabled,
                dimension: _logoDiameter,
                onPick: onPickLogo,
                onRemove: onRemoveLogo,
              ),
            ),
          ],
        ),
        SizedBox(height: _logoDiameter / 2 + AppSpacing.sm),
        if (secondaryCovers.isNotEmpty || canAddMore) ...[
          SizedBox(
            height: _secondaryDimension,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: secondaryCovers.length + (canAddMore ? 1 : 0),
              separatorBuilder: (context, index) =>
                  const SizedBox(width: AppSpacing.sm),
              itemBuilder: (context, index) {
                if (index >= secondaryCovers.length) {
                  return _AddCoverTile(
                    dimension: _secondaryDimension,
                    uploading: uploadingCover,
                    onTap: onAddCover,
                  );
                }
                final url = secondaryCovers[index];
                return _CoverTile(
                  url: url,
                  dimension: _secondaryDimension,
                  enabled: enabled,
                  onRemove: () => onRemoveCover(url),
                );
              },
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
        ],
        Text(
          '${coverUrls.length}/$maxCovers',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }
}

class _LogoAvatar extends StatelessWidget {
  const _LogoAvatar({
    required this.logoUrl,
    required this.uploading,
    required this.enabled,
    required this.dimension,
    required this.onPick,
    required this.onRemove,
  });

  final String? logoUrl;
  final bool uploading;
  final bool enabled;
  final double dimension;
  final VoidCallback onPick;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SizedBox(
      width: dimension,
      height: dimension,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              color: Theme.of(context).scaffoldBackgroundColor,
              shape: BoxShape.circle,
            ),
            child: ClipOval(
              child: Material(
                color: colors.surfaceContainerHighest,
                child: InkWell(
                  onTap: enabled && !uploading ? onPick : null,
                  child: Tooltip(
                    message: context.l10n.salonChangeLogo,
                    child: logoUrl == null
                        ? Center(
                            child: uploading
                                ? const CircularProgressIndicator(
                                    strokeWidth: 2,
                                  )
                                : Icon(
                                    Icons.add_a_photo_outlined,
                                    color: colors.onSurfaceVariant,
                                  ),
                          )
                        : Opacity(
                            opacity: uploading ? 0.4 : 1,
                            child: AppNetworkImage(
                              url: logoUrl,
                              memoryWidth: 192,
                            ),
                          ),
                  ),
                ),
              ),
            ),
          ),
          if (uploading && logoUrl != null)
            const Positioned.fill(
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            ),
          // No separate edit badge — the whole logo circle is already
          // tappable (onPick above), so a second pencil icon crowding the
          // same small avatar was a redundant affordance, not a clearer one.
          if (enabled && !uploading && logoUrl != null)
            Positioned(
              top: 0,
              right: 0,
              child: _CircleIconButton(
                icon: Icons.close,
                background: colors.error,
                foreground: colors.onError,
                onTap: onRemove,
                tooltip: context.l10n.salonRemove,
                size: 20,
                iconSize: 12,
              ),
            ),
        ],
      ),
    );
  }
}

class _CircleIconButton extends StatelessWidget {
  const _CircleIconButton({
    required this.icon,
    required this.background,
    required this.foreground,
    required this.onTap,
    required this.tooltip,
    this.size = 28,
    this.iconSize = 16,
  });

  final IconData icon;
  final Color background;
  final Color foreground;
  final VoidCallback onTap;
  final String tooltip;
  final double size;
  final double iconSize;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: tooltip,
    child: SizedBox(
      width: size,
      height: size,
      child: Material(
        color: background,
        shape: const CircleBorder(),
        elevation: 2,
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: Center(
            child: Icon(icon, size: iconSize, color: foreground),
          ),
        ),
      ),
    ),
  );
}

class _CoverTile extends StatelessWidget {
  const _CoverTile({
    required this.url,
    required this.dimension,
    required this.enabled,
    required this.onRemove,
  });

  final String url;
  final double dimension;
  final bool enabled;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: dimension,
    height: dimension,
    child: Stack(
      clipBehavior: Clip.none,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(AppRadii.md),
          child: AppNetworkImage(url: url, memoryWidth: dimension.toInt() * 2),
        ),
        if (enabled)
          Positioned(
            top: -6,
            right: -6,
            child: _CircleIconButton(
              icon: Icons.close,
              background: Theme.of(context).colorScheme.error,
              foreground: Theme.of(context).colorScheme.onError,
              onTap: onRemove,
              tooltip: context.l10n.salonRemove,
            ),
          ),
      ],
    ),
  );
}

class _AddCoverTile extends StatelessWidget {
  const _AddCoverTile({
    required this.dimension,
    required this.uploading,
    required this.onTap,
  });

  final double dimension;
  final bool uploading;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SizedBox(
      width: dimension,
      height: dimension,
      child: Material(
        color: colors.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppRadii.md),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadii.md),
          onTap: uploading ? null : onTap,
          child: Center(
            child: uploading
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Icon(
                    Icons.add_photo_alternate_outlined,
                    color: colors.onSurfaceVariant,
                  ),
          ),
        ),
      ),
    );
  }
}
