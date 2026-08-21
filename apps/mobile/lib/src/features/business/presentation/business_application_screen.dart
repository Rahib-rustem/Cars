import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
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

  @override
  Widget build(BuildContext context) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    if (!authenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(context.l10n.businessTitle)),
        body: SignInRequiredView(
          onSignIn: () => const OtpRoute().push<void>(context),
        ),
      );
    }
    final controller = ref.watch(businessApplicationControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.businessTitle)),
      body: SafeArea(child: _body(context, controller)),
    );
  }

  Widget _body(BuildContext context, BusinessApplicationController controller) {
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
    return _form(context, controller);
  }

  Widget _form(BuildContext context, BusinessApplicationController controller) {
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
        Wrap(
          spacing: AppSpacing.sm,
          children: [
            ChoiceChip(
              label: Text(context.l10n.businessTypeShowroom),
              selected: controller.businessType == BusinessType.showroom,
              onSelected: (_) =>
                  controller.setBusinessType(BusinessType.showroom),
            ),
            ChoiceChip(
              label: Text(context.l10n.businessTypeImporter),
              selected: controller.businessType == BusinessType.importer,
              onSelected: (_) =>
                  controller.setBusinessType(BusinessType.importer),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.profileFirstName,
          initialValue: controller.firstName,
          onChanged: (value) => controller.firstName = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.profileLastName,
          initialValue: controller.lastName,
          onChanged: (value) => controller.lastName = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.profileEmail,
          initialValue: controller.email,
          keyboardType: TextInputType.emailAddress,
          onChanged: (value) => controller.email = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessCompanyName,
          initialValue: controller.companyName,
          onChanged: (value) => controller.companyName = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessTaxId,
          initialValue: controller.taxId,
          onChanged: (value) => controller.taxId = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessRegNo,
          initialValue: controller.businessRegNo,
          onChanged: (value) => controller.businessRegNo = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessWebsite,
          initialValue: controller.website,
          keyboardType: TextInputType.url,
          onChanged: (value) => controller.website = value,
        ),
        const SizedBox(height: AppSpacing.md),
        _field(
          label: context.l10n.businessNotes,
          initialValue: controller.notes,
          maxLines: 4,
          onChanged: (value) => controller.notes = value,
        ),
        if (controller.businessType == BusinessType.importer) ...[
          const SizedBox(height: AppSpacing.lg),
          Text(
            context.l10n.businessMakesLabel,
            style: Theme.of(context).textTheme.titleSmall,
          ),
          const SizedBox(height: AppSpacing.xs),
          _MakesPicker(
            selected: controller.makes,
            onToggle: controller.toggleMake,
          ),
        ],
        const SizedBox(height: AppSpacing.lg),
        Text(
          context.l10n.businessDocumentsLabel,
          style: Theme.of(context).textTheme.titleSmall,
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(
          context.l10n.businessDocumentsHint,
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: AppSpacing.sm),
        Wrap(
          spacing: AppSpacing.sm,
          runSpacing: AppSpacing.sm,
          children: [
            for (final url in controller.documents)
              Chip(
                avatar: const Icon(Icons.description_outlined, size: 18),
                label: Text(
                  url.split('/').last,
                  overflow: TextOverflow.ellipsis,
                ),
                onDeleted: () => controller.removeDocument(url),
              ),
            ActionChip(
              avatar: controller.uploadingDocument
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.add, size: 18),
              label: Text(context.l10n.businessAddDocument),
              onPressed: controller.uploadingDocument
                  ? null
                  : () => _pickDocument(controller),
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

  Future<void> _pickDocument(BusinessApplicationController controller) async {
    final result = await FilePicker.pickFile(
      type: FileType.custom,
      allowedExtensions: const ['pdf'],
    );
    final path = result?.path;
    if (path == null) return;
    await controller.addDocument(File(path));
  }

  Future<void> _submit(BusinessApplicationController controller) async {
    final submitted = await controller.submit();
    if (submitted && mounted) setState(() => _showForm = false);
  }

  String _errorMessage(BuildContext context, AppFailure failure) =>
      switch (failure.code) {
        'auth.email_in_use' => context.l10n.profileEmailInUse,
        'validation.email' => context.l10n.profileEmailInvalid,
        'network.unavailable' => context.l10n.profileNetworkError,
        'dealer.already_has_business_type' =>
          context.l10n.businessAlreadyHasType,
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
