import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_controller.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_providers.dart';

class SalonScreen extends ConsumerWidget {
  const SalonScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    if (!authenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(context.l10n.salonTitle)),
        body: SignInRequiredView(
          onSignIn: () => const OtpRoute().push<void>(context),
        ),
      );
    }
    final controller = ref.watch(salonControllerProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.salonTitle),
        actions: [
          if (controller.salon != null)
            IconButton(
              onPressed: () => const SalonPreviewRoute().push<void>(context),
              icon: const Icon(Icons.visibility_outlined),
              tooltip: context.l10n.salonPreview,
            ),
        ],
      ),
      body: SafeArea(child: _body(context, controller)),
    );
  }

  Widget _body(BuildContext context, SalonController controller) {
    if (controller.loading && controller.salon == null) {
      return const _SalonSkeleton();
    }
    if (controller.salon == null) {
      return Center(
        child: OutlinedButton(
          onPressed: controller.load,
          child: Text(context.l10n.catalogRetry),
        ),
      );
    }
    return _SalonForm(controller: controller);
  }
}

/// Mirrors the form's own hero (cover + overlapping logo) plus a few field
/// rows, so the page doesn't collapse to a tiny spinner and then snap open
/// to its full height once the salon profile loads.
class _SalonSkeleton extends StatelessWidget {
  const _SalonSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        const AspectRatio(
          aspectRatio: 16 / 9,
          child: ShimmerBox(borderRadius: AppRadii.lg),
        ),
        const SizedBox(height: AppSpacing.lg + 48),
        for (var i = 0; i < 4; i++) ...[
          const ShimmerBox(height: 56),
          const SizedBox(height: AppSpacing.md),
        ],
      ],
    ),
  );
}

class _SalonForm extends ConsumerStatefulWidget {
  const _SalonForm({required this.controller});

  final SalonController controller;

  @override
  ConsumerState<_SalonForm> createState() => _SalonFormState();
}

class _SalonFormState extends ConsumerState<_SalonForm> {
  final _picker = ImagePicker();
  final _addressField = TextEditingController();

  @override
  void dispose() {
    _addressField.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    final salon = controller.salon!;
    final editable = controller.canEditForm;
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        _StatusBanner(salon: salon),
        const SizedBox(height: AppSpacing.md),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            onPressed: () => const SalonPreviewRoute().push<void>(context),
            icon: const Icon(Icons.visibility_outlined),
            label: Text(context.l10n.salonPreview),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        if (controller.failure case final failure?) ...[
          MaterialBanner(
            content: Text(_errorMessage(context, failure)),
            actions: [
              TextButton(
                onPressed: controller.clearFailure,
                child: Text(context.l10n.authDismiss),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
        ],
        _CoverAndLogoSection(
          coverUrls: controller.coverPhotoUrls,
          logoUrl: controller.logoUrl,
          uploadingCover: controller.uploadingCover,
          uploadingLogo: controller.uploadingLogo,
          enabled: editable,
          onAddCover: () => _pickCover(controller),
          onRemoveCover: controller.removeCoverPhoto,
          onPickLogo: () => _pickLogo(controller),
          onRemoveLogo: controller.removeLogo,
        ),
        const SizedBox(height: AppSpacing.lg),
        _field(
          label: context.l10n.salonCompanyName,
          initialValue: controller.companyName,
          enabled: editable,
          onChanged: (value) => controller.companyName = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonTagline,
          initialValue: controller.tagline,
          enabled: editable,
          helperText: context.l10n.salonTaglineHint,
          maxLength: 80,
          onChanged: (value) => controller.tagline = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessTaxId,
          initialValue: controller.taxId,
          enabled: editable,
          onChanged: (value) => controller.taxId = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonDescription,
          initialValue: controller.description,
          enabled: editable,
          maxLines: 4,
          onChanged: (value) => controller.description = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _CityField(
          value: controller.city,
          enabled: editable,
          onChanged: controller.setCity,
        ),
        const SizedBox(height: AppSpacing.md),
        _SectionLabel(context.l10n.salonAddresses),
        const SizedBox(height: AppSpacing.xs),
        _AddressChips(
          addresses: controller.addresses,
          enabled: editable,
          onRemove: controller.removeAddress,
        ),
        if (editable) ...[
          const SizedBox(height: AppSpacing.xs),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _addressField,
                  decoration: InputDecoration(
                    isDense: true,
                    hintText: context.l10n.salonAddAddress,
                  ),
                  onSubmitted: (_) => _addAddress(controller),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.add),
                onPressed: () => _addAddress(controller),
              ),
            ],
          ),
        ],
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonWebsite,
          initialValue: controller.website,
          enabled: editable,
          keyboardType: TextInputType.url,
          onChanged: (value) => controller.website = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonPhone,
          initialValue: controller.phone,
          enabled: editable,
          keyboardType: TextInputType.phone,
          onChanged: (value) => controller.phone = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonWhatsapp,
          initialValue: controller.whatsapp,
          enabled: editable,
          keyboardType: TextInputType.phone,
          onChanged: (value) => controller.whatsapp = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonEmail,
          initialValue: controller.email,
          enabled: editable,
          keyboardType: TextInputType.emailAddress,
          errorText: controller.hasValidEmail
              ? null
              : context.l10n.profileEmailInvalid,
          onChanged: (value) {
            controller.email = value;
            setState(() {});
          },
        ),
        const SizedBox(height: AppSpacing.md),
        _WorkingHoursField(
          value: controller.workingHours,
          enabled: editable,
          onChanged: (value) => controller.workingHours = value,
        ),
        const SizedBox(height: AppSpacing.lg),
        _SectionLabel(context.l10n.salonServices),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(context.l10n.salonOffersFinancing),
          value: controller.offersFinancing,
          onChanged: editable ? controller.toggleFinancing : null,
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(context.l10n.salonOffersTradeIn),
          value: controller.offersTradeIn,
          onChanged: editable ? controller.toggleTradeIn : null,
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(context.l10n.salonOffersWarranty),
          value: controller.offersWarranty,
          onChanged: editable ? controller.toggleWarranty : null,
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(context.l10n.salonOffersTestDrive),
          value: controller.offersTestDrive,
          onChanged: editable ? controller.toggleTestDrive : null,
        ),
        const SizedBox(height: AppSpacing.lg),
        if (editable) ...[
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: controller.saving
                      ? null
                      : () => controller.saveDraft(),
                  child: Text(context.l10n.salonSaveDraft),
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: FilledButton(
                  onPressed:
                      controller.isComplete &&
                          controller.hasValidEmail &&
                          controller.canSubmitForm &&
                          !controller.submitting
                      ? () => controller.submit()
                      : null,
                  child: Text(context.l10n.salonSubmit),
                ),
              ),
            ],
          ),
          if (!controller.isComplete || !controller.hasValidEmail) ...[
            const SizedBox(height: AppSpacing.xs),
            Text(
              controller.isComplete
                  ? context.l10n.profileEmailInvalid
                  : context.l10n.salonIncomplete,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: Theme.of(context).colorScheme.error,
              ),
            ),
          ],
        ],
        if (salon.canActivate) ...[
          const SizedBox(height: AppSpacing.sm),
          FilledButton(
            onPressed: controller.activating
                ? null
                : () => controller.activate(),
            child: Text(context.l10n.salonActivate),
          ),
        ],
        if (salon.canDeactivate) ...[
          const SizedBox(height: AppSpacing.sm),
          OutlinedButton(
            onPressed: controller.deactivating
                ? null
                : () => controller.deactivate(),
            style: OutlinedButton.styleFrom(
              foregroundColor: Theme.of(context).colorScheme.error,
            ),
            child: Text(context.l10n.salonDeactivate),
          ),
        ],
      ],
    );
  }

  Widget _field({
    required String label,
    required String initialValue,
    required ValueChanged<String> onChanged,
    bool enabled = true,
    TextInputType? keyboardType,
    int maxLines = 1,
    int? maxLength,
    String? helperText,
    String? errorText,
  }) => TextFormField(
    initialValue: initialValue,
    enabled: enabled,
    onChanged: onChanged,
    keyboardType: keyboardType,
    maxLines: maxLines,
    maxLength: maxLength,
    decoration: InputDecoration(
      labelText: label,
      helperText: helperText,
      errorText: errorText,
    ),
  );

  void _addAddress(SalonController controller) {
    controller.addAddress(_addressField.text);
    _addressField.clear();
  }

  Future<void> _pickLogo(SalonController controller) async {
    final file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null) return;
    await controller.setLogo(File(file.path));
  }

  Future<void> _pickCover(SalonController controller) async {
    final file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null) return;
    await controller.addCoverPhoto(File(file.path));
  }

  String _errorMessage(BuildContext context, AppFailure failure) =>
      switch (failure.code) {
        'validation.email' => context.l10n.profileEmailInvalid,
        'network.unavailable' => context.l10n.profileNetworkError,
        _ => context.l10n.salonSaveError,
      };
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.label, {this.required = false});
  final String label;
  final bool required;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme.titleSmall;
    if (!required) return Text(label, style: style);
    return Text.rich(
      TextSpan(
        text: label,
        style: style,
        children: [
          TextSpan(
            text: ' *',
            style: style?.copyWith(color: Theme.of(context).colorScheme.error),
          ),
        ],
      ),
    );
  }
}

class _StatusBanner extends StatelessWidget {
  const _StatusBanner({required this.salon});

  final DealerSalon salon;

  @override
  Widget build(BuildContext context) {
    final (label, color) = switch (salon.status) {
      SalonStatus.active => (context.l10n.salonStatusActive, Colors.green),
      SalonStatus.ready => (context.l10n.salonStatusReady, Colors.blue),
      SalonStatus.pendingReview => (
        context.l10n.salonStatusPendingReview,
        Colors.amber.shade800,
      ),
      SalonStatus.draft => (context.l10n.salonStatusDraft, Colors.grey),
      SalonStatus.none => (context.l10n.salonStatusDraft, Colors.grey),
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: AppSpacing.xs,
          runSpacing: AppSpacing.xs,
          children: [
            Chip(
              label: Text(label, style: TextStyle(color: color)),
              backgroundColor: color.withValues(alpha: 0.12),
            ),
            if (salon.profileChangeStatus == SalonProfileChangeStatus.pending)
              Chip(
                label: Text(
                  context.l10n.salonChangePending,
                  style: TextStyle(color: Colors.amber.shade800),
                ),
                backgroundColor: Colors.amber.withValues(alpha: 0.12),
              ),
          ],
        ),
        if (_description(context) case final description?) ...[
          const SizedBox(height: AppSpacing.xs),
          Text(description, style: Theme.of(context).textTheme.bodySmall),
        ],
        if (salon.profileRejectReason?.isNotEmpty ?? false) ...[
          const SizedBox(height: AppSpacing.xs),
          Text(
            '${context.l10n.salonRejectReason}: ${salon.profileRejectReason}',
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
      ],
    );
  }

  /// Explains what's actually going on for each status — same intent as
  /// web's `dash.salon.*.desc` copy, most importantly telling the dealer
  /// that a pending change doesn't take their already-approved profile
  /// offline while it's being reviewed.
  String? _description(BuildContext context) {
    if (salon.profileChangeStatus == SalonProfileChangeStatus.pending) {
      return context.l10n.salonChangePendingDesc;
    }
    return switch (salon.status) {
      SalonStatus.pendingReview => context.l10n.salonPendingReviewDesc,
      SalonStatus.ready => context.l10n.salonReadyDesc,
      _ => null,
    };
  }
}

/// A big, legible hero cover banner with the logo overlapping its bottom
/// edge — the standard business-page layout (Facebook/LinkedIn company
/// pages) instead of a row of thumbnails so small the cover photo was
/// unrecognizable. Extra cover photos (beyond the primary one shown in the
/// banner) sit in a smaller row underneath.
class _CoverAndLogoSection extends StatelessWidget {
  const _CoverAndLogoSection({
    required this.coverUrls,
    required this.logoUrl,
    required this.uploadingCover,
    required this.uploadingLogo,
    required this.enabled,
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
    final canAddMore = enabled && coverUrls.length < SalonController.maxCovers;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionLabel(context.l10n.salonCoverPhotos, required: true),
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
          '${coverUrls.length}/${SalonController.maxCovers}',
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
          child: Center(child: Icon(icon, size: iconSize, color: foreground)),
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

class _AddressChips extends StatelessWidget {
  const _AddressChips({
    required this.addresses,
    required this.enabled,
    required this.onRemove,
  });

  final List<String> addresses;
  final bool enabled;
  final ValueChanged<String> onRemove;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: AppSpacing.sm,
    runSpacing: AppSpacing.sm,
    children: [
      for (final address in addresses)
        Chip(
          label: Text(address, overflow: TextOverflow.ellipsis),
          onDeleted: enabled ? () => onRemove(address) : null,
        ),
    ],
  );
}

class _WorkingHoursField extends StatelessWidget {
  const _WorkingHoursField({
    required this.value,
    required this.enabled,
    required this.onChanged,
  });

  final String value;
  final bool enabled;
  final ValueChanged<String> onChanged;

  static final _pattern = RegExp(r'^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})$');

  @override
  Widget build(BuildContext context) {
    final match = _pattern.firstMatch(value.trim());
    final start = match?.group(1);
    final end = match?.group(2);
    return InkWell(
      onTap: enabled ? () => _pick(context) : null,
      child: InputDecorator(
        decoration: InputDecoration(labelText: context.l10n.salonWorkingHours),
        child: Text(
          start != null && end != null
              ? '$start - $end'
              : context.l10n.salonWorkingHoursPlaceholder,
        ),
      ),
    );
  }

  Future<void> _pick(BuildContext context) async {
    final match = _pattern.firstMatch(value.trim());
    final startInitial = match != null
        ? _parseTime(match.group(1)!)
        : const TimeOfDay(hour: 9, minute: 0);
    final endInitial = match != null
        ? _parseTime(match.group(2)!)
        : const TimeOfDay(hour: 18, minute: 0);

    final start = await showTimePicker(
      context: context,
      initialTime: startInitial,
    );
    if (start == null || !context.mounted) return;
    final end = await showTimePicker(context: context, initialTime: endInitial);
    if (end == null) return;
    onChanged('${_format(start)} - ${_format(end)}');
  }

  TimeOfDay _parseTime(String value) {
    final parts = value.split(':');
    return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
  }

  String _format(TimeOfDay time) =>
      '${time.hour.toString().padLeft(2, '0')}:${time.minute.toString().padLeft(2, '0')}';
}

class _CityField extends ConsumerWidget {
  const _CityField({
    required this.value,
    required this.enabled,
    required this.onChanged,
  });

  final String? value;
  final bool enabled;
  final ValueChanged<String?> onChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final hasValue = (value ?? '').trim().isNotEmpty;
    return InkWell(
      onTap: enabled ? () => _openPicker(context, ref) : null,
      child: InputDecorator(
        decoration: InputDecoration(labelText: context.l10n.salonCity),
        child: Text(
          hasValue ? value! : context.l10n.listingLocationPlaceholder,
        ),
      ),
    );
  }

  Future<void> _openPicker(BuildContext context, WidgetRef ref) async {
    final selected = await showModalBottomSheet<ListingCatalogOption>(
      context: context,
      isScrollControlled: true,
      builder: (context) => _CitySheet(ref: ref),
    );
    if (selected != null) onChanged(selected.name);
  }
}

class _CitySheet extends StatefulWidget {
  const _CitySheet({required this.ref});

  final WidgetRef ref;

  @override
  State<_CitySheet> createState() => _CitySheetState();
}

class _CitySheetState extends State<_CitySheet> {
  final _search = TextEditingController();
  Timer? _debounce;
  var _loading = true;
  List<ListingCatalogOption> _results = const [];

  @override
  void initState() {
    super.initState();
    _fetch('');
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _onQueryChanged(String value) {
    _debounce?.cancel();
    final trimmed = value.trim();
    _debounce = Timer(
      trimmed.isEmpty ? Duration.zero : const Duration(milliseconds: 300),
      () => _fetch(trimmed),
    );
  }

  Future<void> _fetch(String query) async {
    setState(() => _loading = true);
    final result = await widget.ref
        .read(listingCatalogRepositoryProvider)
        .getCities(search: query.isEmpty ? null : query);
    if (!mounted) return;
    setState(() {
      _loading = false;
      _results = switch (result) {
        Success(value: final loaded) => loaded,
        Failure() => const [],
      };
    });
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(
      left: AppSpacing.lg,
      right: AppSpacing.lg,
      top: AppSpacing.lg,
      bottom: MediaQuery.of(context).viewInsets.bottom + AppSpacing.lg,
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          context.l10n.salonCity,
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: AppSpacing.sm),
        TextField(
          controller: _search,
          autofocus: true,
          decoration: InputDecoration(
            isDense: true,
            prefixIcon: const Icon(Icons.search, size: 18),
            hintText: context.l10n.listingOptionSearchHint,
          ),
          onChanged: _onQueryChanged,
        ),
        const SizedBox(height: AppSpacing.sm),
        SizedBox(
          height: 320,
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _results.isEmpty
              ? Center(child: Text(context.l10n.listingOptionSearchEmpty))
              : GridView.builder(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisExtent: 44,
                    crossAxisSpacing: AppSpacing.xs,
                    mainAxisSpacing: AppSpacing.xs,
                  ),
                  itemCount: _results.length,
                  itemBuilder: (context, index) {
                    final city = _results[index];
                    return OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(city),
                      child: Text(city.name, overflow: TextOverflow.ellipsis),
                    );
                  },
                ),
        ),
      ],
    ),
  );
}
