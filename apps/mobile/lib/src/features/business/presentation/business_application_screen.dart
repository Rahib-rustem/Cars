import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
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

  bool get _authenticated =>
      ref.read(sessionControllerProvider).status ==
      SessionStatus.authenticated;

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
        if (!authed) ...[
          Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Text(
                context.l10n.businessPublishGuestHint,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.md),
        ],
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
        _field(
          label: context.l10n.businessPhone,
          initialValue: controller.phone,
          keyboardType: TextInputType.phone,
          onChanged: (value) => controller.phone = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessWhatsapp,
          initialValue: controller.whatsapp,
          keyboardType: TextInputType.phone,
          onChanged: (value) => controller.whatsapp = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessTaxId,
          initialValue: controller.taxId,
          onChanged: (value) => controller.taxId = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessAddress,
          initialValue: controller.address,
          onChanged: (value) => controller.address = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonCity,
          initialValue: controller.city,
          onChanged: (value) => controller.city = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.salonWorkingHours,
          initialValue: controller.workingHours,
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
        _sectionLabel(context, context.l10n.salonServices),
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

        const SizedBox(height: AppSpacing.lg),
        CheckboxListTile(
          value: controller.officialRequested,
          onChanged: (value) =>
              controller.setOfficialRequested(value ?? false),
          title: Text(context.l10n.businessOfficialCheckbox),
          subtitle: Text(context.l10n.businessOfficialHint),
          contentPadding: EdgeInsets.zero,
          controlAffinity: ListTileControlAffinity.leading,
        ),
        if (controller.officialRequested) ...[
          const SizedBox(height: AppSpacing.lg),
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
  }) => TextFormField(
    initialValue: initialValue,
    onChanged: onChanged,
    keyboardType: keyboardType,
    maxLines: maxLines,
    decoration: InputDecoration(labelText: label),
  );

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

class _BusinessApplicationSkeleton extends StatelessWidget {
  const _BusinessApplicationSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        for (var i = 0; i < 5; i++) ...[
          const ShimmerBox(height: 56),
          const SizedBox(height: AppSpacing.md),
        ],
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
