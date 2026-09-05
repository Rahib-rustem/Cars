import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/chip_list_field.dart';
import 'package:avtoline_mobile/src/app/widgets/collapsible_form_section.dart';
import 'package:avtoline_mobile/src/app/widgets/cover_and_logo_picker.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/app/widgets/working_hours_field.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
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
  // Plain fields on this State, not ExpansionTile's own PageStorage-based
  // restoration — see CollapsibleFormSection.controller for why.
  final _basicController = ExpansibleController();
  final _contactController = ExpansibleController();
  final _servicesController = ExpansibleController();

  @override
  void dispose() {
    _basicController.dispose();
    _contactController.dispose();
    _servicesController.dispose();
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
        CoverAndLogoPicker(
          coverUrls: controller.coverPhotoUrls,
          logoUrl: controller.logoUrl,
          uploadingCover: controller.uploadingCover,
          uploadingLogo: controller.uploadingLogo,
          enabled: editable,
          maxCovers: SalonController.maxCovers,
          onAddCover: () => _pickCover(controller),
          onRemoveCover: controller.removeCoverPhoto,
          onPickLogo: () => _pickLogo(controller),
          onRemoveLogo: controller.removeLogo,
        ),
        const SizedBox(height: AppSpacing.lg),
        CollapsibleFormSection(
          controller: _basicController,
          title: context.l10n.salonSectionBasic,
          subtitle: _basicSummary(context, controller),
          initiallyExpanded: true,
          children: [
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
              label: context.l10n.salonDescription,
              initialValue: controller.description,
              enabled: editable,
              maxLines: 4,
              onChanged: (value) => controller.description = value,
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        CollapsibleFormSection(
          controller: _contactController,
          title: context.l10n.salonSectionContact,
          subtitle: _contactSummary(context, controller),
          children: [
            _CityField(
              value: controller.city,
              enabled: editable,
              onChanged: controller.setCity,
            ),
            const SizedBox(height: AppSpacing.md),
            ChipListField(
              label: context.l10n.salonAddresses,
              values: controller.addresses,
              enabled: editable,
              addHint: context.l10n.salonAddAddress,
              onAdd: controller.addAddress,
              onRemove: controller.removeAddress,
            ),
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
              onChanged: (value) {
                controller.phone = value;
                setState(() {});
              },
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
            WorkingHoursField(
              value: controller.workingHours,
              enabled: editable,
              onChanged: (value) => controller.workingHours = value,
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        CollapsibleFormSection(
          controller: _servicesController,
          title: context.l10n.salonServices,
          subtitle: _servicesSummary(context, controller),
          children: [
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
          ],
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
                      controller.isPublishable &&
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
          if (!controller.isPublishable || !controller.hasValidEmail) ...[
            const SizedBox(height: AppSpacing.xs),
            Text(
              controller.isPublishable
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
        'media.duplicate_image' => context.l10n.mediaDuplicateImageError,
        _ => context.l10n.salonSaveError,
      };
}

/// One-line "what's already here" summary per group, shown as the
/// [ExpansionTile] subtitle while collapsed — mirrors web's accordion
/// summaries (§ SalonVerificationView, 2026-09-05) so nothing reads as
/// silently hidden.
String _basicSummary(BuildContext context, SalonController controller) {
  final name = controller.companyName.trim();
  if (name.isEmpty) return context.l10n.salonSectionEmpty;
  final tagline = controller.tagline.trim();
  return tagline.isEmpty ? name : '$name · $tagline';
}

String _contactSummary(BuildContext context, SalonController controller) {
  final filled = [
    controller.addresses.isNotEmpty,
    controller.phone.trim().isNotEmpty,
    controller.whatsapp.trim().isNotEmpty,
    controller.email.trim().isNotEmpty,
    controller.workingHours.trim().isNotEmpty,
  ].where((v) => v).length;
  return filled > 0
      ? context.l10n.salonContactFilledCount(filled, 5)
      : context.l10n.salonSectionEmpty;
}

String _servicesSummary(BuildContext context, SalonController controller) {
  final count = [
    controller.offersFinancing,
    controller.offersTradeIn,
    controller.offersWarranty,
    controller.offersTestDrive,
  ].where((v) => v).length;
  return count > 0
      ? context.l10n.salonServicesSelectedCount(count)
      : context.l10n.salonSectionEmpty;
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
