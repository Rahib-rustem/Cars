import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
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
      return const Center(child: CircularProgressIndicator());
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
        _SectionLabel(context.l10n.salonLogo),
        const SizedBox(height: AppSpacing.xs),
        _LogoPicker(
          logoUrl: controller.logoUrl,
          uploading: controller.uploadingLogo,
          enabled: editable,
          onPick: () => _pickLogo(controller),
          onRemove: controller.removeLogo,
        ),
        const SizedBox(height: AppSpacing.lg),
        _SectionLabel(context.l10n.salonCoverPhotos),
        const SizedBox(height: AppSpacing.xs),
        _CoverPhotosPicker(
          urls: controller.coverPhotoUrls,
          uploading: controller.uploadingCover,
          enabled: editable,
          onAdd: () => _pickCover(controller),
          onRemove: controller.removeCoverPhoto,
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
    String? errorText,
  }) => TextFormField(
    initialValue: initialValue,
    enabled: enabled,
    onChanged: onChanged,
    keyboardType: keyboardType,
    maxLines: maxLines,
    decoration: InputDecoration(labelText: label, errorText: errorText),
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
  const _SectionLabel(this.label);
  final String label;

  @override
  Widget build(BuildContext context) =>
      Text(label, style: Theme.of(context).textTheme.titleSmall);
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

class _LogoPicker extends StatelessWidget {
  const _LogoPicker({
    required this.logoUrl,
    required this.uploading,
    required this.enabled,
    required this.onPick,
    required this.onRemove,
  });

  final String? logoUrl;
  final bool uploading;
  final bool enabled;
  final VoidCallback onPick;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      CircleAvatar(
        radius: 32,
        backgroundImage: logoUrl != null ? NetworkImage(logoUrl!) : null,
        child: logoUrl == null ? const Icon(Icons.storefront) : null,
      ),
      const SizedBox(width: AppSpacing.md),
      if (enabled)
        Expanded(
          child: Wrap(
            spacing: AppSpacing.sm,
            children: [
              OutlinedButton(
                onPressed: uploading ? null : onPick,
                child: uploading
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Text(context.l10n.salonChangeLogo),
              ),
              if (logoUrl != null)
                TextButton(
                  onPressed: onRemove,
                  child: Text(context.l10n.salonRemove),
                ),
            ],
          ),
        ),
    ],
  );
}

class _CoverPhotosPicker extends StatelessWidget {
  const _CoverPhotosPicker({
    required this.urls,
    required this.uploading,
    required this.enabled,
    required this.onAdd,
    required this.onRemove,
  });

  final List<String> urls;
  final bool uploading;
  final bool enabled;
  final VoidCallback onAdd;
  final ValueChanged<String> onRemove;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 88,
    child: ListView(
      scrollDirection: Axis.horizontal,
      children: [
        for (final url in urls)
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.sm),
            child: Stack(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(AppRadii.md),
                  child: Image.network(
                    url,
                    width: 88,
                    height: 88,
                    fit: BoxFit.cover,
                  ),
                ),
                if (enabled)
                  Positioned(
                    top: 2,
                    right: 2,
                    child: GestureDetector(
                      onTap: () => onRemove(url),
                      child: const CircleAvatar(
                        radius: 12,
                        backgroundColor: Colors.black54,
                        child: Icon(Icons.close, size: 14, color: Colors.white),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        if (enabled && urls.length < SalonController.maxCovers)
          SizedBox(
            width: 88,
            height: 88,
            child: OutlinedButton(
              onPressed: uploading ? null : onAdd,
              child: uploading
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.add_photo_alternate_outlined),
            ),
          ),
      ],
    ),
  );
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
