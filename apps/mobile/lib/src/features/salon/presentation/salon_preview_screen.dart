import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_controller.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_providers.dart';

/// Mirrors web's `SalonPreviewView` — shows the public-facing salon card
/// exactly as a buyer would see it, sourced from the *live in-progress
/// form state* rather than a re-fetch. Web reaches for `sessionStorage` to
/// carry unsaved edits across a full page navigation; on mobile the same
/// [SalonController] instance stays alive under this pushed route (it's
/// `.autoDispose` but the Salon edit screen underneath keeps a listener),
/// so watching the same provider here is the native equivalent — no
/// transient-storage plumbing needed.
class SalonPreviewScreen extends ConsumerWidget {
  const SalonPreviewScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(salonControllerProvider);
    final salon = controller.salon;
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.salonPreviewTitle),
        actions: [
          if (salon?.canActivate ?? false)
            TextButton(
              onPressed: controller.activating
                  ? null
                  : () => _activate(context, controller),
              child: Text(context.l10n.salonActivate),
            ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            _LiveBanner(salon: salon, controller: controller),
            const SizedBox(height: AppSpacing.md),
            _CoverGallery(urls: controller.coverPhotoUrls),
            const SizedBox(height: AppSpacing.md),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipOval(
                  child: SizedBox.square(
                    dimension: 56,
                    child: controller.logoUrl == null
                        ? const ColoredBox(
                            color: Colors.transparent,
                            child: Icon(Icons.storefront),
                          )
                        : AppNetworkImage(
                            url: controller.logoUrl,
                            memoryWidth: 112,
                            placeholder: const Icon(Icons.storefront),
                          ),
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              controller.companyName.isEmpty
                                  ? context.l10n.salonTitle
                                  : controller.companyName,
                              style: Theme.of(context).textTheme.titleLarge,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          if (salon?.verified ?? false) ...[
                            const SizedBox(width: AppSpacing.xs),
                            Icon(
                              Icons.verified,
                              size: 18,
                              color: Theme.of(context).colorScheme.primary,
                            ),
                          ],
                        ],
                      ),
                      if (controller.tagline.trim().isNotEmpty)
                        Text(
                          controller.tagline.trim(),
                          style: Theme.of(context).textTheme.bodySmall,
                          overflow: TextOverflow.ellipsis,
                        ),
                      if (salon?.businessType != null)
                        Text(
                          salon!.businessType == BusinessType.importer
                              ? context.l10n.businessTypeImporter
                              : context.l10n.businessTypeShowroom,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            if (controller.addresses.isNotEmpty)
              _InfoRow(
                icon: Icons.location_on_outlined,
                text: controller.addresses.join(', '),
              ),
            if ((controller.city ?? '').isNotEmpty)
              _InfoRow(icon: Icons.map_outlined, text: controller.city!),
            if (_previewPhone(controller).isNotEmpty)
              _InfoRow(
                icon: Icons.call_outlined,
                text: _previewPhone(controller),
              ),
            if (controller.workingHours.isNotEmpty)
              _InfoRow(
                icon: Icons.schedule_outlined,
                text: controller.workingHours,
              ),
            if (controller.website.isNotEmpty)
              _InfoRow(icon: Icons.language_outlined, text: controller.website),
            const SizedBox(height: AppSpacing.md),
            if (controller.description.isNotEmpty) ...[
              Text(
                context.l10n.salonDescription,
                style: Theme.of(context).textTheme.titleSmall,
              ),
              const SizedBox(height: AppSpacing.xs),
              Text(controller.description),
              const SizedBox(height: AppSpacing.md),
            ],
            _FeatureChips(controller: controller),
          ],
        ),
      ),
    );
  }

  /// Same fallback web relies on: an empty salon-level phone falls back to
  /// the dealer's own account (login) phone, so the public card always
  /// shows *some* contact number.
  String _previewPhone(SalonController controller) =>
      controller.phone.isNotEmpty
      ? controller.phone
      : (controller.salon?.published.phone ?? '');

  Future<void> _activate(
    BuildContext context,
    SalonController controller,
  ) async {
    final activated = await controller.activate();
    if (!context.mounted || !activated) return;
    Navigator.of(context).pop();
  }
}

class _LiveBanner extends StatelessWidget {
  const _LiveBanner({required this.salon, required this.controller});

  final DealerSalon? salon;
  final SalonController controller;

  @override
  Widget build(BuildContext context) {
    final isLive = salon?.status == SalonStatus.active;
    final label = isLive
        ? context.l10n.salonPreviewLive
        : _statusLabel(context, salon?.status);
    return MaterialBanner(
      backgroundColor: isLive
          ? Colors.green.withValues(alpha: 0.12)
          : Colors.grey.withValues(alpha: 0.12),
      content: Text(label),
      actions: const [SizedBox.shrink()],
    );
  }

  String _statusLabel(BuildContext context, SalonStatus? status) =>
      switch (status) {
        SalonStatus.ready => context.l10n.salonStatusReady,
        SalonStatus.pendingReview => context.l10n.salonStatusPendingReview,
        SalonStatus.active => context.l10n.salonStatusActive,
        _ => context.l10n.salonStatusDraft,
      };
}

/// Auto-advances through every cover photo (looping back to the first
/// after the last) whenever there's more than one — a buyer looking at
/// this preview would otherwise only ever see the primary cover and never
/// notice the others exist unless they happened to swipe.
class _CoverGallery extends StatefulWidget {
  const _CoverGallery({required this.urls});

  final List<String> urls;

  @override
  State<_CoverGallery> createState() => _CoverGalleryState();
}

class _CoverGalleryState extends State<_CoverGallery> {
  static const _interval = Duration(seconds: 4);

  late final PageController _controller;
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _controller = PageController();
    _startAutoSlide();
  }

  @override
  void didUpdateWidget(covariant _CoverGallery oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.urls.length != widget.urls.length) {
      _page = 0;
      _startAutoSlide();
    }
  }

  void _startAutoSlide() {
    _timer?.cancel();
    if (widget.urls.length < 2) return;
    _timer = Timer.periodic(_interval, (_) {
      if (!mounted) return;
      setState(() => _page = (_page + 1) % widget.urls.length);
      _controller.animateToPage(
        _page,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final urls = widget.urls;
    if (urls.isEmpty) {
      return AspectRatio(
        aspectRatio: 16 / 9,
        child: Container(
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          child: const Center(child: Icon(Icons.image_outlined, size: 40)),
        ),
      );
    }
    return AspectRatio(
      aspectRatio: 16 / 9,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadii.md),
        child: Stack(
          alignment: Alignment.bottomCenter,
          children: [
            PageView(
              controller: _controller,
              onPageChanged: (index) => setState(() => _page = index),
              children: [for (final url in urls) AppNetworkImage(url: url)],
            ),
            if (urls.length > 1)
              Padding(
                padding: const EdgeInsets.only(bottom: AppSpacing.sm),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (var i = 0; i < urls.length; i++)
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        margin: const EdgeInsets.symmetric(horizontal: 2),
                        width: i == _page ? 16 : 6,
                        height: 6,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(
                            alpha: i == _page ? 1 : 0.5,
                          ),
                          borderRadius: BorderRadius.circular(AppRadii.pill),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: AppSpacing.xs),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: Theme.of(context).colorScheme.secondary),
        const SizedBox(width: AppSpacing.xs),
        Expanded(child: Text(text)),
      ],
    ),
  );
}

class _FeatureChips extends StatelessWidget {
  const _FeatureChips({required this.controller});

  final SalonController controller;

  @override
  Widget build(BuildContext context) {
    final chips = <String>[
      if (controller.offersFinancing) context.l10n.salonOffersFinancing,
      if (controller.offersTradeIn) context.l10n.salonOffersTradeIn,
      if (controller.offersWarranty) context.l10n.salonOffersWarranty,
      if (controller.offersTestDrive) context.l10n.salonOffersTestDrive,
    ];
    if (chips.isEmpty) return const SizedBox.shrink();
    return Wrap(
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.sm,
      children: [for (final label in chips) Chip(label: Text(label))],
    );
  }
}
