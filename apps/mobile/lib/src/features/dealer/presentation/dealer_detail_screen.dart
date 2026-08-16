import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_detail_controller.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';

class DealerDetailScreen extends ConsumerStatefulWidget {
  const DealerDetailScreen({required this.slug, super.key});

  final String slug;

  @override
  ConsumerState<DealerDetailScreen> createState() =>
      _DealerDetailScreenState();
}

class _DealerDetailScreenState extends ConsumerState<DealerDetailScreen> {
  late final DealerDetailController _controller;

  @override
  void initState() {
    super.initState();
    _controller = DealerDetailController(
      ref.read(dealerRepositoryProvider),
      widget.slug,
    )..addListener(_refresh);
    Future<void>.microtask(_controller.load);
  }

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.dealerProfileTitle)),
      body: SafeArea(child: _body()),
    );
  }

  Widget _body() {
    if (_controller.loading) return const _DealerDetailSkeleton();
    if (_controller.failure case final failure?) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.catalogErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.load,
      );
    }
    final profile = _controller.profile;
    if (profile == null) return const SizedBox.shrink();
    return SingleChildScrollView(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: AppSizes.contentMaxWidth),
          child: _DealerContent(
            profile: profile,
            phoneDialer: ref.read(phoneDialerProvider),
          ),
        ),
      ),
    );
  }
}

class _DealerContent extends StatelessWidget {
  const _DealerContent({required this.profile, required this.phoneDialer});

  final DealerProfile profile;
  final PhoneDialer phoneDialer;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AspectRatio(
          aspectRatio: 16 / 9,
          child: ColoredBox(
            color: colors.surfaceContainerHighest,
            child: AppNetworkImage(url: profile.coverPhotoUrl),
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(AppSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(AppRadii.sm),
                    child: SizedBox(
                      width: 56,
                      height: 56,
                      child: profile.logoUrl == null
                          ? ColoredBox(
                              color: colors.surfaceContainerHighest,
                              child: Icon(
                                Icons.storefront_outlined,
                                color: colors.onSurfaceVariant,
                              ),
                            )
                          : AppNetworkImage(
                              url: profile.logoUrl,
                              memoryWidth: 112,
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
                                profile.companyName,
                                style: Theme.of(context).textTheme.titleLarge
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                            ),
                            if (profile.verified) ...[
                              const SizedBox(width: AppSpacing.xs),
                              Tooltip(
                                message: context.l10n.detailVerifiedDealer,
                                child: Icon(
                                  Icons.verified,
                                  color: colors.primary,
                                ),
                              ),
                            ],
                          ],
                        ),
                        Text(
                          context.l10n.dealerListingsCount(
                            profile.activeListingCount,
                          ),
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(color: colors.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              if (profile.description?.trim().isNotEmpty ?? false) ...[
                const SizedBox(height: AppSpacing.md),
                Text(profile.description!.trim()),
              ],
              // An importer has no physical showroom — address/hours would
              // be misleading, matching the same rule the backend already
              // applies to what counts as "active" for one at all.
              if (!profile.isImporter) ...[
                if (profile.address?.trim().isNotEmpty ?? false ||
                    (profile.city?.trim().isNotEmpty ?? false)) ...[
                  const SizedBox(height: AppSpacing.md),
                  _InfoRow(
                    icon: Icons.location_on_outlined,
                    text: [
                      profile.address,
                      profile.city,
                    ].where((v) => v?.trim().isNotEmpty ?? false).join(', '),
                  ),
                ],
                if (profile.workingHours?.trim().isNotEmpty ?? false) ...[
                  const SizedBox(height: AppSpacing.xs),
                  _InfoRow(
                    icon: Icons.access_time,
                    text: profile.workingHours!.trim(),
                  ),
                ],
              ],
              if (profile.phone?.trim().isNotEmpty ?? false) ...[
                const SizedBox(height: AppSpacing.md),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: () => phoneDialer.call(profile.phone!),
                    icon: const Icon(Icons.phone_outlined),
                    label: Text(
                      context.l10n.detailCallPhone(profile.phone!),
                    ),
                  ),
                ),
              ],
              const SizedBox(height: AppSpacing.lg),
            ],
          ),
        ),
      ],
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Icon(
        icon,
        size: 18,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
      const SizedBox(width: AppSpacing.xs),
      Expanded(child: Text(text)),
    ],
  );
}

class _DealerDetailSkeleton extends StatelessWidget {
  const _DealerDetailSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const AspectRatio(aspectRatio: 16 / 9, child: ShimmerBox()),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                ShimmerBox(height: 24, width: 200),
                SizedBox(height: AppSpacing.sm),
                ShimmerBox(height: 16, width: 260),
                SizedBox(height: AppSpacing.sm),
                ShimmerBox(height: 16, width: 220),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
