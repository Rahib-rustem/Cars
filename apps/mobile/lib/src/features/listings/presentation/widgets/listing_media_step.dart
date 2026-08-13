import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';

class ListingMediaStep extends StatelessWidget {
  const ListingMediaStep({
    required this.coordinator,
    required this.onBack,
    required this.onContinue,
    super.key,
  });

  final ListingMediaCoordinator coordinator;
  final VoidCallback onBack;
  final VoidCallback onContinue;

  @override
  Widget build(BuildContext context) {
    final uploads = coordinator.uploads;
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        Text(
          context.l10n.listingMediaTitle,
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(
          context.l10n.listingMediaMinimumDescription(
            coordinator.minimumImages,
          ),
        ),
        const SizedBox(height: AppSpacing.md),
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
            OutlinedButton.icon(
              onPressed: coordinator.picking ? null : coordinator.pickVideo,
              icon: const Icon(Icons.video_library_outlined),
              label: Text(context.l10n.listingMediaVideo),
            ),
          ],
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
        const SizedBox(height: AppSpacing.lg),
        ReorderableListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: uploads.items.length,
          onReorderItem: coordinator.reorder,
          itemBuilder: (context, index) {
            final item = uploads.items[index];
            return Card(
              key: ValueKey(item.asset.localId),
              child: ListTile(
                leading: Icon(
                  item.asset.type == ListingMediaType.image
                      ? Icons.image_outlined
                      : Icons.videocam_outlined,
                ),
                title: Text(
                  item.asset.filename,
                  overflow: TextOverflow.ellipsis,
                ),
                subtitle: _MediaStatus(item: item),
                trailing: _MediaActions(
                  item: item,
                  onUpload: () => coordinator.upload(item.asset.localId),
                  onCancel: () => coordinator.cancel(item.asset.localId),
                  onRemove: () => coordinator.remove(item.asset.localId),
                ),
              ),
            );
          },
        ),
        const SizedBox(height: AppSpacing.md),
        FilledButton.tonal(
          onPressed: uploads.items.isEmpty ? null : coordinator.uploadPending,
          child: Text(context.l10n.listingMediaUploadAll),
        ),
        const SizedBox(height: AppSpacing.lg),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: onBack,
                child: Text(context.l10n.listingBack),
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: FilledButton(
                onPressed: coordinator.readyForSubmit ? onContinue : null,
                child: Text(context.l10n.listingContinue),
              ),
            ),
          ],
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

class _MediaStatus extends StatelessWidget {
  const _MediaStatus({required this.item});
  final ListingMediaItem item;

  @override
  Widget build(BuildContext context) {
    if (item.status == ListingMediaUploadStatus.uploading) {
      return LinearProgressIndicator(value: item.progress);
    }
    return Text(switch (item.status) {
      ListingMediaUploadStatus.queued => context.l10n.listingMediaQueued,
      ListingMediaUploadStatus.uploaded => context.l10n.listingMediaUploaded,
      ListingMediaUploadStatus.failed => context.l10n.listingMediaFailed,
      ListingMediaUploadStatus.cancelled => context.l10n.listingMediaCancelled,
      ListingMediaUploadStatus.uploading => '',
    });
  }
}

class _MediaActions extends StatelessWidget {
  const _MediaActions({
    required this.item,
    required this.onUpload,
    required this.onCancel,
    required this.onRemove,
  });

  final ListingMediaItem item;
  final VoidCallback onUpload;
  final VoidCallback onCancel;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (item.status == ListingMediaUploadStatus.uploading)
          IconButton(onPressed: onCancel, icon: const Icon(Icons.close))
        else if (item.status != ListingMediaUploadStatus.uploaded)
          IconButton(
            onPressed: onUpload,
            icon: const Icon(Icons.cloud_upload_outlined),
          ),
        IconButton(onPressed: onRemove, icon: const Icon(Icons.delete_outline)),
      ],
    );
  }
}
