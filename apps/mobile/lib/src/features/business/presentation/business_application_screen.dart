import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/chip_list_field.dart';
import 'package:avtoline_mobile/src/app/widgets/collapsible_form_section.dart';
import 'package:avtoline_mobile/src/app/widgets/cover_and_logo_picker.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/working_hours_field.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/inline_otp_sheet.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_controller.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';

class BusinessApplicationScreen extends ConsumerStatefulWidget {
  const BusinessApplicationScreen({super.key});

  @override
  ConsumerState<BusinessApplicationScreen> createState() =>
      _BusinessApplicationScreenState();
}

class _BusinessApplicationScreenState
    extends ConsumerState<BusinessApplicationScreen> {
  bool _showForm = false;
  final _picker = ImagePicker();

  bool get _authenticated =>
      ref.read(sessionControllerProvider).status == SessionStatus.authenticated;

  @override
  void initState() {
    super.initState();
    // A guest has no /dealers/me application yet — skip the load (it 401s) and go
    // straight to a blank form; the phone is confirmed via OTP at submit.
    if (_authenticated) {
      Future<void>.microtask(
        () => ref.read(businessApplicationControllerProvider).load(),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = ref.watch(businessApplicationControllerProvider);
    final authed =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.businessTitle)),
      body: SafeArea(child: _body(context, controller, authed: authed)),
    );
  }

  Widget _body(
    BuildContext context,
    BusinessApplicationController controller, {
    required bool authed,
  }) {
    if (controller.loading) {
      return const _BusinessApplicationSkeleton();
    }
    final application = controller.application;
    if (application != null &&
        application.status != BusinessApplicationStatus.rejected &&
        !_showForm) {
      return _StatusPanel(application: application);
    }
    if (application != null &&
        application.status == BusinessApplicationStatus.rejected &&
        !_showForm) {
      return _StatusPanel(
        application: application,
        onReapply: () => setState(() => _showForm = true),
      );
    }
    return _form(context, controller, authed: authed);
  }

  Widget _form(
    BuildContext context,
    BusinessApplicationController controller, {
    required bool authed,
  }) {
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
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
        // Applicant — personal, never shown on the public page. Their own
        // mobile number is confirmed via OTP at submit (guest) or taken
        // straight from the account (authed) — never a form field here.
        _sectionLabel(context, context.l10n.businessSectionApplicant),
        Text(
          authed
              ? context.l10n.businessMobileHint
              : context.l10n.businessMobileOtpHint,
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: AppSpacing.sm),
        _field(
          label: context.l10n.businessApplicantName,
          initialValue: controller.applicantName,
          onChanged: (value) => controller.applicantName = value,
        ),

        const SizedBox(height: AppSpacing.lg),
        _sectionLabel(context, context.l10n.businessSectionBusiness),
        // "Rəsmi nümayəndə" moved up, ahead of the company fields — ticking
        // it is what actually determines Diler vs Distributor, so it reads
        // as a decision made up front, not an afterthought at the bottom.
        Card(
          margin: EdgeInsets.zero,
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CheckboxListTile(
                  value: controller.officialRequested,
                  onChanged: (value) =>
                      controller.setOfficialRequested(value ?? false),
                  title: Text(context.l10n.businessOfficialCheckbox),
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                ),
                Text(
                  context.l10n.businessOfficialHint,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                if (controller.officialRequested) ...[
                  const SizedBox(height: AppSpacing.md),
                  Text(
                    context.l10n.businessOfficialMakesLabel,
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  _MakesPicker(
                    selected: controller.makes,
                    onToggle: controller.toggleMake,
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessCompanyName,
          initialValue: controller.companyName,
          onChanged: (value) => controller.companyName = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessTagline,
          initialValue: controller.tagline,
          maxLines: 2,
          onChanged: (value) => controller.tagline = value,
        ),
        const SizedBox(height: AppSpacing.md),
        // Same-purpose fields grouped on one row — phone + WhatsApp, then
        // website + email.
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: _field(
                label: context.l10n.businessPhone,
                initialValue: controller.phone,
                keyboardType: TextInputType.phone,
                onChanged: (value) => controller.phone = value,
              ),
            ),
            const SizedBox(width: AppSpacing.md),
            Expanded(
              child: _field(
                label: context.l10n.businessWhatsapp,
                initialValue: controller.whatsapp,
                keyboardType: TextInputType.phone,
                onChanged: (value) => controller.whatsapp = value,
              ),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.md),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: _field(
                label: context.l10n.businessWebsite,
                initialValue: controller.website,
                keyboardType: TextInputType.url,
                onChanged: (value) => controller.website = value,
              ),
            ),
            const SizedBox(width: AppSpacing.md),
            Expanded(
              child: _field(
                label: context.l10n.salonEmail,
                initialValue: controller.contactEmail,
                keyboardType: TextInputType.emailAddress,
                errorText: controller.hasValidEmail
                    ? null
                    : context.l10n.profileEmailInvalid,
                onChanged: (value) {
                  controller.contactEmail = value;
                  setState(() {});
                },
              ),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.md),
        ChipListField(
          label: context.l10n.businessAddress,
          values: controller.addresses,
          enabled: true,
          addHint: context.l10n.salonAddAddress,
          onAdd: controller.addAddress,
          onRemove: controller.removeAddress,
        ),

        const SizedBox(height: AppSpacing.lg),
        CollapsibleFormSection(
          title: context.l10n.businessSectionDetails,
          subtitle: context.l10n.businessSectionDetailsHint,
          children: [
            WorkingHoursField(
              value: controller.workingHours,
              enabled: true,
              onChanged: (value) => controller.workingHours = value,
            ),
            const SizedBox(height: AppSpacing.md),
            _field(
              label: context.l10n.salonDescription,
              initialValue: controller.about,
              maxLines: 3,
              onChanged: (value) => controller.about = value,
            ),
            const SizedBox(height: AppSpacing.lg),
            CoverAndLogoPicker(
              coverUrls: controller.coverPhotoUrls,
              logoUrl: controller.logoUrl,
              uploadingCover: controller.uploadingCover,
              uploadingLogo: controller.uploadingLogo,
              enabled: true,
              maxCovers: BusinessApplicationController.maxCovers,
              onAddCover: () => _pickCover(controller),
              onRemoveCover: controller.removeCoverPhoto,
              onPickLogo: () => _pickLogo(controller),
              onRemoveLogo: controller.removeLogo,
            ),
            const SizedBox(height: AppSpacing.lg),
            Text(
              context.l10n.salonServices,
              style: Theme.of(context).textTheme.titleSmall,
            ),
            SwitchListTile(
              value: controller.offersFinancing,
              onChanged: controller.setOffersFinancing,
              title: Text(context.l10n.salonOffersFinancing),
              contentPadding: EdgeInsets.zero,
            ),
            SwitchListTile(
              value: controller.offersTradeIn,
              onChanged: controller.setOffersTradeIn,
              title: Text(context.l10n.salonOffersTradeIn),
              contentPadding: EdgeInsets.zero,
            ),
            SwitchListTile(
              value: controller.offersWarranty,
              onChanged: controller.setOffersWarranty,
              title: Text(context.l10n.salonOffersWarranty),
              contentPadding: EdgeInsets.zero,
            ),
            SwitchListTile(
              value: controller.offersTestDrive,
              onChanged: controller.setOffersTestDrive,
              title: Text(context.l10n.salonOffersTestDrive),
              contentPadding: EdgeInsets.zero,
            ),
          ],
        ),

        const SizedBox(height: AppSpacing.lg),
        FilledButton(
          onPressed: controller.canSubmit ? () => _submit(controller) : null,
          child: Text(context.l10n.businessSubmit),
        ),
      ],
    );
  }

  Widget _sectionLabel(BuildContext context, String label) => Padding(
    padding: const EdgeInsets.only(bottom: AppSpacing.sm),
    child: Text(label, style: Theme.of(context).textTheme.titleSmall),
  );

  Widget _field({
    required String label,
    required String initialValue,
    required ValueChanged<String> onChanged,
    TextInputType? keyboardType,
    int maxLines = 1,
    String? errorText,
  }) => TextFormField(
    initialValue: initialValue,
    onChanged: onChanged,
    keyboardType: keyboardType,
    maxLines: maxLines,
    decoration: InputDecoration(labelText: label, errorText: errorText),
  );

  Future<void> _pickLogo(BusinessApplicationController controller) async {
    final file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null) return;
    await controller.setLogo(File(file.path));
  }

  Future<void> _pickCover(BusinessApplicationController controller) async {
    final file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null) return;
    await controller.addCoverPhoto(File(file.path));
  }

  Future<void> _submit(BusinessApplicationController controller) async {
    if (!_authenticated) {
      // Confirm a mobile number via OTP first — it becomes the applicant's
      // account, then the filled-in draft is posted on that fresh session
      // (the form state on `controller` is preserved across this).
      final ok = await InlineOtpSheet.show(
        context,
        prompt: context.l10n.businessOtpPrompt,
      );
      if (!ok || !mounted) return;
    }
    final submitted = await controller.submit();
    if (submitted && mounted) setState(() => _showForm = false);
  }

  String _errorMessage(BuildContext context, AppFailure failure) =>
      switch (failure.code) {
        'network.unavailable' => context.l10n.profileNetworkError,
        'dealer.already_has_business_type' =>
          context.l10n.businessAlreadyHasType,
        'dealer.company_name_taken' => context.l10n.businessCompanyNameTaken,
        _ => context.l10n.businessSubmitError,
      };
}

/// Mirrors the real form's shape (applicant name, official card, company
/// fields, collapsed details bar, submit) so the page doesn't collapse to a
/// tiny spinner and then snap open to its full height once it loads.
class _BusinessApplicationSkeleton extends StatelessWidget {
  const _BusinessApplicationSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        const ShimmerBox(height: 56),
        const SizedBox(height: AppSpacing.lg),
        const ShimmerBox(height: 72, borderRadius: AppRadii.md),
        const SizedBox(height: AppSpacing.md),
        for (var i = 0; i < 4; i++) ...[
          const ShimmerBox(height: 56),
          const SizedBox(height: AppSpacing.md),
        ],
        const ShimmerBox(height: 56, borderRadius: AppRadii.md),
        const SizedBox(height: AppSpacing.lg),
        const ShimmerBox(height: 48),
      ],
    ),
  );
}

class _MakesPicker extends ConsumerStatefulWidget {
  const _MakesPicker({required this.selected, required this.onToggle});

  final List<String> selected;
  final ValueChanged<String> onToggle;

  @override
  ConsumerState<_MakesPicker> createState() => _MakesPickerState();
}

class _MakesPickerState extends ConsumerState<_MakesPicker> {
  List<String> _options = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final result = await ref.read(catalogRepositoryProvider).getMakes();
    if (!mounted) return;
    setState(() {
      _loading = false;
      if (result case Success(value: final makes)) {
        _options = makes.map((option) => option.name).toList();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      // A thin LinearProgressIndicator reserved almost no height, so the
      // Documents section + submit button below jumped down the moment
      // the real (multi-row) chip Wrap replaced it — reserve roughly the
      // same footprint with placeholder pills instead.
      return const Wrap(
        spacing: AppSpacing.sm,
        runSpacing: AppSpacing.sm,
        children: [
          ShimmerBox(width: 72, height: 32, borderRadius: AppRadii.pill),
          ShimmerBox(width: 96, height: 32, borderRadius: AppRadii.pill),
          ShimmerBox(width: 64, height: 32, borderRadius: AppRadii.pill),
          ShimmerBox(width: 88, height: 32, borderRadius: AppRadii.pill),
          ShimmerBox(width: 60, height: 32, borderRadius: AppRadii.pill),
          ShimmerBox(width: 100, height: 32, borderRadius: AppRadii.pill),
        ],
      );
    }
    return Wrap(
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.sm,
      children: [
        for (final make in _options)
          FilterChip(
            label: Text(make),
            selected: widget.selected.contains(make),
            onSelected: (_) => widget.onToggle(make),
          ),
      ],
    );
  }
}

class _StatusPanel extends StatelessWidget {
  const _StatusPanel({required this.application, this.onReapply});

  final BusinessApplication application;
  final VoidCallback? onReapply;

  @override
  Widget build(BuildContext context) {
    final (label, color) = switch (application.status) {
      BusinessApplicationStatus.approved => (
        context.l10n.businessStatusApproved,
        Colors.green,
      ),
      BusinessApplicationStatus.rejected => (
        context.l10n.businessStatusRejected,
        Theme.of(context).colorScheme.error,
      ),
      BusinessApplicationStatus.pending => (
        context.l10n.businessStatusPending,
        Colors.amber.shade800,
      ),
    };
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              application.companyName,
              style: Theme.of(context).textTheme.titleLarge,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.xs),
            Center(
              child: Chip(
                label: Text(label, style: TextStyle(color: color)),
                backgroundColor: color.withValues(alpha: 0.12),
              ),
            ),
            if (application.createdAt != null) ...[
              const SizedBox(height: AppSpacing.md),
              Text(
                '${context.l10n.businessSubmittedAt}: '
                        '${application.createdAt!.toLocal()}'
                    .split('.')
                    .first,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            if (application.reviewNote?.isNotEmpty ?? false) ...[
              const SizedBox(height: AppSpacing.md),
              Text(
                context.l10n.businessReviewNote,
                style: Theme.of(context).textTheme.labelLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: AppSpacing.xxs),
              Text(application.reviewNote!, textAlign: TextAlign.center),
            ],
            if (onReapply != null) ...[
              const SizedBox(height: AppSpacing.lg),
              OutlinedButton(
                onPressed: onReapply,
                child: Text(context.l10n.businessReapply),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
