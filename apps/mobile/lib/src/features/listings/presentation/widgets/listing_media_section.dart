import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_failure_text.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// Web's three required photo angles (`Step3Media.tsx`'s
/// `angleChecklist`) — a photo simply landing at position 0/1/2 in the
/// list satisfies that slot, same "position is the tag" rule web uses
/// (nothing here inspects the photo itself).
const _requiredAngleCount = 3;

/// Web's actual "Avtoline warm palette" car-angle illustrations
/// (`CarFrontIcon`/`CarRearIcon`/`CarInteriorIcon` in
/// `packages/ui/src/components/icons/index.tsx`, shown via `CarAngleArt`
/// inside each empty `GhostSlot`) — copied here as standalone SVGs.
const _angleAssets = [
  'assets/car_angles/front.svg',
  'assets/car_angles/rear.svg',
  'assets/car_angles/interior.svg',
];

class ListingMediaSection extends StatelessWidget {
  const ListingMediaSection({required this.coordinator, super.key});

  final ListingMediaCoordinator coordinator;

  @override
  Widget build(BuildContext context) {
    final uploads = coordinator.uploads;
    // Angle slots are photos only — video is a fully separate slot below,
    // exactly like web's `photoSlots`/`videoSlot` split.
    final images = uploads.items
        .where((item) => item.asset.type == ListingMediaType.image)
        .toList();
    final canAddImage =
        !coordinator.picking && images.length < ListingMediaAsset.maximumImages;
    final hasVideo = uploads.items.any(
      (item) => item.asset.type == ListingMediaType.video,
    );
    final angleLabels = [
      context.l10n.listingMediaAngleFront,
      context.l10n.listingMediaAngleRear,
      context.l10n.listingMediaAngleDashboard,
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingMediaTitle),
        const SizedBox(height: AppSpacing.xxs),
        Text(
          context.l10n.listingMediaMinimumDescription(
            coordinator.minimumImages,
          ),
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk),
        ),
        const SizedBox(height: AppSpacing.sm),
        // Amber, not red — this is a posting rule, not a failure state.
        // Red is reserved for genuine upload/picker errors below, so
        // reusing it here would read as "something went wrong" instead
        // of "here's what not to submit".
        _MediaNotice(
          icon: Icons.warning_amber_outlined,
          color: AppColors.warning,
          text: context.l10n.listingMediaPhotoWarning,
        ),
        const SizedBox(height: AppSpacing.sm),
        Text(
          context.l10n.listingMediaRequiredAnglesTitle(
            images.length.clamp(0, _requiredAngleCount),
            _requiredAngleCount,
          ),
          style: Theme.of(context).textTheme.labelSmall?.copyWith(
            color: AppColors.mutedInk,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: AppSpacing.xs),
        // A single grid: the first three tiles either show the photo
        // already in that position or a non-interactive ghost guide for
        // it (matching web's `GhostSlot` — the photo simply lands in
        // that slot once picked, it isn't dragged onto it), then any
        // further photos, then the add-photo tiles. Nothing is added
        // separately "below" the guides the way a standalone button row
        // would read.
        Wrap(
          alignment: WrapAlignment.center,
          spacing: AppSpacing.sm,
          runSpacing: AppSpacing.sm,
          children: [
            for (var index = 0; index < images.length; index++)
              _DraggableMediaTile(
                key: ValueKey(images[index].asset.localId),
                index: _masterIndex(uploads.items, images[index]),
                onReorder: coordinator.reorder,
                child: _MediaTile(
                  item: images[index],
                  isPrimary: index == 0,
                  onUpload: () =>
                      coordinator.upload(images[index].asset.localId),
                  onCancel: () =>
                      coordinator.cancel(images[index].asset.localId),
                  onRemove: () =>
                      coordinator.remove(images[index].asset.localId),
                ),
              ),
            for (
              var index = images.length;
              index < _requiredAngleCount;
              index++
            )
              _GhostSlot(asset: _angleAssets[index], label: angleLabels[index]),
            if (canAddImage) ...[
              _AddTile(
                icon: Icons.camera_alt_outlined,
                label: context.l10n.listingMediaCamera,
                onTap: coordinator.takePhoto,
              ),
              _AddTile(
                icon: Icons.photo_library_outlined,
                label: context.l10n.listingMediaGallery,
                onTap: coordinator.pickGallery,
              ),
            ],
          ],
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(
          context.l10n.listingMediaPhotoLimits,
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk),
        ),
        const SizedBox(height: AppSpacing.lg),
        Row(
          children: [
            Text(
              context.l10n.listingMediaVideo,
              style: Theme.of(context).textTheme.labelLarge,
            ),
            const SizedBox(width: AppSpacing.xs),
            _OptionalTag(text: context.l10n.listingMediaVideoOptionalBadge),
          ],
        ),
        const SizedBox(height: AppSpacing.xs),
        _MediaNotice(
          icon: Icons.info_outline,
          color: AppColors.mutedInk,
          text: context.l10n.listingMediaVideoGuidance,
        ),
        const SizedBox(height: AppSpacing.sm),
        Wrap(
          spacing: AppSpacing.sm,
          runSpacing: AppSpacing.sm,
          children: [
            OutlinedButton.icon(
              onPressed: coordinator.picking || hasVideo
                  ? null
                  : coordinator.pickVideo,
              icon: const Icon(Icons.video_library_outlined),
              label: Text(context.l10n.listingMediaGalleryVideo),
            ),
            OutlinedButton.icon(
              onPressed: coordinator.picking || hasVideo
                  ? null
                  : coordinator.recordVideo,
              icon: const Icon(Icons.videocam_outlined),
              label: Text(context.l10n.listingMediaRecordVideo),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(
          context.l10n.listingMediaVideoSpec,
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk),
        ),
        const SizedBox(height: AppSpacing.sm),
        Text(
          context.l10n.listingMediaPrivacy,
          style: Theme.of(context).textTheme.bodySmall,
        ),
        if (coordinator.pickerFailure != null) ...[
          const SizedBox(height: AppSpacing.sm),
          Text(
            coordinator.pickerFailure ==
                    ListingMediaPickerFailure.permissionDenied
                ? context.l10n.listingMediaPermissionDenied
                : context.l10n.listingMediaPickerError,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        if (coordinator.addFailure != null) ...[
          const SizedBox(height: AppSpacing.sm),
          Text(
            _addFailure(context, coordinator.addFailure!),
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        // the server's reason for each refused upload, once per distinct reason
        // (MEDIA-MOB-020: before 2026-11-02 only the tile turned red)
        for (final reason in {
          for (final item in uploads.items)
            if (item.status == ListingMediaUploadStatus.failed)
              listingMediaFailureText(context.l10n, item.failure),
        }) ...[
          const SizedBox(height: AppSpacing.sm),
          Text(
            reason,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        // The video, if any, still gets its own tile — the required-angle
        // grid above is photos-only, same split web keeps.
        if (uploads.items.any(
          (item) => item.asset.type == ListingMediaType.video,
        )) ...[
          const SizedBox(height: AppSpacing.sm),
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: [
              for (final item in uploads.items)
                if (item.asset.type == ListingMediaType.video)
                  _MediaTile(
                    item: item,
                    isPrimary: false,
                    onUpload: () => coordinator.upload(item.asset.localId),
                    onCancel: () => coordinator.cancel(item.asset.localId),
                    onRemove: () => coordinator.remove(item.asset.localId),
                  ),
            ],
          ),
        ],
        const SizedBox(height: AppSpacing.md),
        _MediaNotice(
          icon: Icons.info_outline,
          color: AppColors.warning,
          text: context.l10n.listingMediaSummary,
        ),
        const SizedBox(height: AppSpacing.md),
        // Everyday picks already upload themselves the instant they land in
        // the grid (see ListingMediaCoordinator) — this only ever matters
        // for retrying a restored-but-unfinished or failed item, which can
        // happen to a guest and a signed-in author alike now that both go
        // through the same real upload.
        FilledButton.tonal(
          onPressed: uploads.items.every(
                (item) => item.status == ListingMediaUploadStatus.uploaded,
              )
              ? null
              : coordinator.uploadPending,
          child: Text(context.l10n.listingMediaUploadAll),
        ),
      ],
    );
  }

  static int _masterIndex(List<ListingMediaItem> all, ListingMediaItem item) =>
      all.indexWhere((x) => x.asset.localId == item.asset.localId);

  String _addFailure(
    BuildContext context,
    ListingMediaAddFailure failure,
  ) => switch (failure) {
    ListingMediaAddFailure.duplicate => context.l10n.listingMediaDuplicate,
    ListingMediaAddFailure.unsupportedType =>
      context.l10n.listingMediaTypeError,
    ListingMediaAddFailure.tooLarge => context.l10n.listingMediaSizeError,
    ListingMediaAddFailure.tooManyImages => context.l10n.listingMediaImageLimit,
    ListingMediaAddFailure.tooManyVideos => context.l10n.listingMediaVideoLimit,
    ListingMediaAddFailure.badDuration => context.l10n.listingMediaDurationError,
  };
}

/// A square thumbnail tile — matches web's photo grid (real preview,
/// status overlay, small action badges) instead of a plain file-list row.
/// Reordering is drag-and-drop now (see [_DraggableMediaTile]), so this
/// tile itself carries no arrow controls — just the photo and its status.
class _MediaTile extends StatelessWidget {
  const _MediaTile({
    required this.item,
    required this.isPrimary,
    required this.onUpload,
    required this.onCancel,
    required this.onRemove,
  });

  static const _size = 96.0;

  final ListingMediaItem item;

  /// The first photo — web treats position 0 as the listing's cover photo,
  /// so it's the only tile that gets the "Əsas şəkil" label.
  final bool isPrimary;
  final VoidCallback onUpload;
  final VoidCallback onCancel;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: _size,
      height: _size,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(AppRadii.md),
            child: Container(
              decoration: BoxDecoration(
                border: Border.all(
                  color: item.status == ListingMediaUploadStatus.failed
                      ? Theme.of(context).colorScheme.error
                      : AppColors.border,
                ),
              ),
              child: _Preview(item: item),
            ),
          ),
          if (item.status == ListingMediaUploadStatus.uploading)
            ColoredBox(
              color: Colors.black.withValues(alpha: 0.35),
              child: Center(
                child: SizedBox.square(
                  dimension: 28,
                  // Indeterminate (no `value`) — a determinate ring at
                  // progress 0 (the common case: the simulated guest
                  // delay never reports real progress, and even a real
                  // upload starts at 0) draws almost nothing and never
                  // animates, which read as "no spinner at all". This
                  // spins continuously regardless of actual progress,
                  // same as web's plain Spinner.
                  child: const CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          if (item.status == ListingMediaUploadStatus.failed)
            const Positioned(
              bottom: 4,
              right: 4,
              child: Icon(Icons.error_outline, size: 16, color: Colors.white),
            ),
          Positioned(
            top: 4,
            right: 4,
            child: _Badge(
              icon: Icons.close,
              onTap: onRemove,
              tooltip: context.l10n.listingMediaRemove,
            ),
          ),
          if (item.status != ListingMediaUploadStatus.uploaded) ...[
            if (item.status == ListingMediaUploadStatus.uploading)
              Positioned(
                bottom: 4,
                right: 4,
                child: _Badge(
                  icon: Icons.close,
                  onTap: onCancel,
                  tooltip: context.l10n.listingMediaCancel,
                ),
              )
            else
              Positioned(
                bottom: 4,
                right: 4,
                child: _Badge(
                  icon: Icons.cloud_upload_outlined,
                  onTap: onUpload,
                  tooltip: context.l10n.listingMediaUploadAll,
                ),
              ),
          ],
          if (isPrimary)
            Positioned(
              bottom: 4,
              left: 4,
              child: _PrimaryBadge(text: context.l10n.listingMediaPrimaryPhoto),
            ),
        ],
      ),
    );
  }
}

/// Long-press-drag handle + drop target combined: dragging any image tile
/// onto another one moves it to that position (matches web's drag-to-reorder
/// grid, replacing the old left/right arrow buttons). [index] is this
/// tile's position in the coordinator's master upload list, which is what
/// [ListingMediaCoordinator.reorder] actually operates on.
class _DraggableMediaTile extends StatelessWidget {
  const _DraggableMediaTile({
    required this.index,
    required this.onReorder,
    required this.child,
    super.key,
  });

  final int index;
  final void Function(int oldIndex, int newIndex) onReorder;
  final Widget child;

  static const _size = 96.0;

  @override
  Widget build(BuildContext context) {
    return DragTarget<int>(
      onWillAcceptWithDetails: (details) => details.data != index,
      onAcceptWithDetails: (details) => onReorder(details.data, index),
      builder: (context, candidateData, rejectedData) {
        return LongPressDraggable<int>(
          data: index,
          feedback: Material(
            color: Colors.transparent,
            child: SizedBox(
              width: _size,
              height: _size,
              child: Opacity(opacity: 0.85, child: child),
            ),
          ),
          childWhenDragging: Opacity(opacity: 0.3, child: child),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppRadii.md + 2),
              border: candidateData.isNotEmpty
                  ? Border.all(color: AppColors.brand, width: 2)
                  : null,
            ),
            child: child,
          ),
        );
      },
    );
  }
}

class _PrimaryBadge extends StatelessWidget {
  const _PrimaryBadge({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: AppColors.brand,
        borderRadius: BorderRadius.circular(AppRadii.sm),
      ),
      child: Text(
        text,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: Colors.white,
          fontWeight: FontWeight.w600,
          fontSize: 11,
        ),
      ),
    );
  }
}

/// A non-interactive guide for a not-yet-filled required angle — matches
/// web's `GhostSlot` exactly: it's purely a visual hint (same size as a
/// real photo tile, illustration + label), not a button. The photo for
/// that slot comes from tapping one of the add-photo tiles, same as web,
/// where it lands here by position, not by being dropped onto this tile.
class _GhostSlot extends StatelessWidget {
  const _GhostSlot({required this.asset, required this.label});

  final String asset;
  final String label;

  static const _size = 96.0;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: _size,
      height: _size,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xxs),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          // A fixed WxH box (not just a fixed height) so all three angle
          // illustrations read as the exact same size regardless of
          // their own native aspect ratio — the front/rear art is
          // ~77:58, the interior/dashboard art is ~86:50 — each is
          // letterboxed to fit this one shared footprint instead of
          // scaling to its own width.
          SizedBox(
            width: 64,
            height: 44,
            child: SvgPicture.asset(asset, fit: BoxFit.contain),
          ),
          const SizedBox(height: AppSpacing.xxs),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: AppColors.mutedInk,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

/// A dashed-border tile the same size as a photo slot, for adding a new
/// photo — mobile's equivalent of web's drag-and-drop file target (no OS
/// file-drag concept applies here, so this is the tap target instead).
class _AddTile extends StatelessWidget {
  const _AddTile({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  static const _size = 96.0;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: onTap,
        child: Container(
          width: _size,
          height: _size,
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xxs),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadii.md),
            border: Border.all(color: AppColors.brand, width: 1.5),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 26, color: AppColors.brand),
              const SizedBox(height: AppSpacing.xxs),
              Text(
                label,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: AppColors.brand,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Preview extends StatelessWidget {
  const _Preview({required this.item});

  final ListingMediaItem item;

  @override
  Widget build(BuildContext context) {
    if (item.asset.type == ListingMediaType.video) {
      return const ColoredBox(
        color: AppColors.canvas,
        child: Icon(Icons.videocam_outlined),
      );
    }
    final publicUrl = item.uploaded?.publicUrl;
    if (publicUrl != null) {
      return Image.network(
        publicUrl,
        fit: BoxFit.cover,
        errorBuilder: (context, error, stackTrace) => const ColoredBox(
          color: AppColors.canvas,
          child: Icon(Icons.image_outlined),
        ),
      );
    }
    return Image.file(
      File(item.asset.path),
      fit: BoxFit.cover,
      errorBuilder: (context, error, stackTrace) => const ColoredBox(
        color: AppColors.canvas,
        child: Icon(Icons.image_outlined),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({
    required this.icon,
    required this.onTap,
    required this.tooltip,
  });

  final IconData icon;
  final VoidCallback onTap;
  final String tooltip;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: CircleAvatar(
          radius: 11,
          backgroundColor: Colors.black54,
          child: Icon(icon, size: 14, color: Colors.white),
        ),
      ),
    );
  }
}

/// A tinted instructional box — warning-red for what's forbidden,
/// muted-gray for video guidance, amber for the closing summary — same
/// colored-notice pattern web uses around its photo/video pickers instead
/// of plain unstyled text.
class _MediaNotice extends StatelessWidget {
  const _MediaNotice({
    required this.icon,
    required this.color,
    required this.text,
  });

  final IconData icon;
  final Color color;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(color: color.withValues(alpha: 0.25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: color),
          const SizedBox(width: AppSpacing.xs),
          Expanded(
            child: Text(
              text,
              style: Theme.of(
                context,
              ).textTheme.bodySmall?.copyWith(color: color),
            ),
          ),
        ],
      ),
    );
  }
}

class _OptionalTag extends StatelessWidget {
  const _OptionalTag({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.xs,
        vertical: 2,
      ),
      decoration: BoxDecoration(
        color: AppColors.border,
        borderRadius: BorderRadius.circular(AppRadii.sm),
      ),
      child: Text(
        text,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: AppColors.mutedInk,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
