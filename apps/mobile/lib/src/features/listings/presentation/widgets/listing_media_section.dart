import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

class ListingMediaSection extends StatelessWidget {
  const ListingMediaSection({
    required this.coordinator,
    this.isAnonymous = false,
    super.key,
  });

  final ListingMediaCoordinator coordinator;

  /// While true (no session yet), upload requires auth the backend doesn't
  /// have, so uploads are deferred to submit time: hide the per-item/"upload
  /// all" actions and let the review section proceed once enough photos are
  /// staged locally, instead of requiring [ListingMediaCoordinator.readyForSubmit].
  final bool isAnonymous;

  @override
  Widget build(BuildContext context) {
    final uploads = coordinator.uploads;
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
        _RequiredAngleChecklist(photoCount: uploads.imageCount),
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
        Wrap(
          spacing: AppSpacing.sm,
          runSpacing: AppSpacing.sm,
          children: [
            OutlinedButton.icon(
              onPressed: coordinator.picking ? null : coordinator.takePhoto,
              icon: const Icon(Icons.camera_alt_outlined),
              label: Text(context.l10n.listingMediaCamera),
            ),
            OutlinedButton.icon(
              onPressed: coordinator.picking ? null : coordinator.pickGallery,
              icon: const Icon(Icons.photo_library_outlined),
              label: Text(context.l10n.listingMediaGallery),
            ),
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
        OutlinedButton.icon(
          onPressed: coordinator.picking ? null : coordinator.pickVideo,
          icon: const Icon(Icons.video_library_outlined),
          label: Text(context.l10n.listingMediaVideo),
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
        if (uploads.items.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.lg),
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: [
              for (final (index, item) in uploads.items.indexed)
                _MediaTile(
                  item: item,
                  isFirst: index == 0,
                  isLast: index == uploads.items.length - 1,
                  isAnonymous: isAnonymous,
                  onUpload: () => coordinator.upload(item.asset.localId),
                  onCancel: () => coordinator.cancel(item.asset.localId),
                  onRemove: () => coordinator.remove(item.asset.localId),
                  onMoveLeft: () => coordinator.reorder(index, index - 1),
                  onMoveRight: () => coordinator.reorder(index, index + 1),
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
        if (!isAnonymous)
          FilledButton.tonal(
            onPressed: uploads.items.isEmpty ? null : coordinator.uploadPending,
            child: Text(context.l10n.listingMediaUploadAll),
          ),
      ],
    );
  }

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
  };
}

/// A square thumbnail tile — matches web's photo grid (real preview,
/// status overlay, small action badges) instead of a plain file-list row.
class _MediaTile extends StatelessWidget {
  const _MediaTile({
    required this.item,
    required this.isFirst,
    required this.isLast,
    required this.isAnonymous,
    required this.onUpload,
    required this.onCancel,
    required this.onRemove,
    required this.onMoveLeft,
    required this.onMoveRight,
  });

  static const _size = 96.0;

  final ListingMediaItem item;
  final bool isFirst;
  final bool isLast;
  final bool isAnonymous;
  final VoidCallback onUpload;
  final VoidCallback onCancel;
  final VoidCallback onRemove;
  final VoidCallback onMoveLeft;
  final VoidCallback onMoveRight;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: _size,
      child: Column(
        children: [
          SizedBox(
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
                        child: CircularProgressIndicator(
                          value: item.progress,
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      ),
                    ),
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
                if (!isAnonymous &&
                    item.status != ListingMediaUploadStatus.uploaded) ...[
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
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.xxs),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _ReorderArrow(
                icon: Icons.chevron_left,
                onTap: isFirst ? null : onMoveLeft,
              ),
              Tooltip(
                message: _statusLabel(context),
                child: _statusIcon(context),
              ),
              _ReorderArrow(
                icon: Icons.chevron_right,
                onTap: isLast ? null : onMoveRight,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _statusIcon(BuildContext context) => switch (item.status) {
    ListingMediaUploadStatus.queued => const Icon(
      Icons.schedule,
      size: 16,
      color: AppColors.mutedInk,
    ),
    ListingMediaUploadStatus.uploaded => const Icon(
      Icons.check_circle,
      size: 16,
      color: AppColors.success,
    ),
    ListingMediaUploadStatus.failed => Icon(
      Icons.error_outline,
      size: 16,
      color: Theme.of(context).colorScheme.error,
    ),
    ListingMediaUploadStatus.cancelled => const Icon(
      Icons.remove_circle_outline,
      size: 16,
      color: AppColors.mutedInk,
    ),
    ListingMediaUploadStatus.uploading => const SizedBox(width: 16),
  };

  String _statusLabel(BuildContext context) => switch (item.status) {
    ListingMediaUploadStatus.queued => context.l10n.listingMediaQueued,
    ListingMediaUploadStatus.uploaded => context.l10n.listingMediaUploaded,
    ListingMediaUploadStatus.failed => context.l10n.listingMediaFailed,
    ListingMediaUploadStatus.cancelled => context.l10n.listingMediaCancelled,
    ListingMediaUploadStatus.uploading => '',
  };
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

class _ReorderArrow extends StatelessWidget {
  const _ReorderArrow({required this.icon, required this.onTap});

  final IconData icon;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      onPressed: onTap,
      icon: Icon(icon, size: 16),
      visualDensity: VisualDensity.compact,
      padding: EdgeInsets.zero,
      constraints: const BoxConstraints(minWidth: 24, minHeight: 24),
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

/// Web's "Mütləq bucaqlar: N/3" checklist (`Step3Media.tsx`'s
/// `angleChecklist`) — three pills (front / rear / interior), each a
/// numbered circle that becomes a checkmark once that many photos have
/// been added. It's a position-based proxy, not a per-photo tag: web
/// doesn't ask which photo is which angle either, it just treats "the
/// Nth photo" as satisfying "the Nth required angle".
class _RequiredAngleChecklist extends StatelessWidget {
  const _RequiredAngleChecklist({required this.photoCount});

  final int photoCount;

  static const _angleLabelKeys = 3;

  /// Web's actual "Avtoline warm palette" car-angle illustrations
  /// (`CarFrontIcon`/`CarRearIcon`/`CarInteriorIcon` in
  /// `packages/ui/src/components/icons/index.tsx`, shown in each empty
  /// upload slot via `CarAngleArt`) — copied here as standalone SVGs
  /// rather than a generic Material icon standing in for them.
  static const _assets = [
    'assets/car_angles/front.svg',
    'assets/car_angles/rear.svg',
    'assets/car_angles/interior.svg',
  ];

  @override
  Widget build(BuildContext context) {
    final labels = [
      context.l10n.listingMediaAngleFront,
      context.l10n.listingMediaAngleRear,
      context.l10n.listingMediaAngleDashboard,
    ];
    final done = photoCount.clamp(0, _angleLabelKeys);
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.canvas,
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            context.l10n.listingMediaRequiredAnglesTitle(done, _angleLabelKeys),
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: AppColors.mutedInk,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Row(
            children: [
              for (final (index, label) in labels.indexed) ...[
                if (index > 0) const SizedBox(width: AppSpacing.xs),
                Expanded(
                  child: _AngleGuideCard(
                    asset: _assets[index],
                    label: label,
                    done: photoCount > index,
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}

class _AngleGuideCard extends StatelessWidget {
  const _AngleGuideCard({
    required this.asset,
    required this.label,
    required this.done,
  });

  final String asset;
  final String label;
  final bool done;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.xs),
      decoration: BoxDecoration(
        color: done ? AppColors.success.withValues(alpha: 0.08) : Colors.white,
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(
          color: done ? AppColors.success : AppColors.border,
          width: done ? 1.5 : 1,
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Stack(
            alignment: Alignment.center,
            children: [
              Opacity(
                // A "ghost" outline until that slot's photo is added —
                // same fade web applies to an empty required-angle slot.
                opacity: done ? 1 : 0.4,
                child: SvgPicture.asset(asset, height: 40),
              ),
              if (done)
                const Positioned(
                  right: 0,
                  top: 0,
                  child: CircleAvatar(
                    radius: 7,
                    backgroundColor: AppColors.success,
                    child: Icon(Icons.check, size: 9, color: Colors.white),
                  ),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.xxs),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: done ? AppColors.success : AppColors.mutedInk,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
