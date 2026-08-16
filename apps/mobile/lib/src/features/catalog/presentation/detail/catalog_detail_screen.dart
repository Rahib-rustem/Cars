import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/platform/content_sharer.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_share_action.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_detail_sections.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_contact_actions.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_media_gallery.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_start_button.dart';

class CatalogDetailScreen extends ConsumerStatefulWidget {
  const CatalogDetailScreen({required this.listingId, super.key});

  final int listingId;

  @override
  ConsumerState<CatalogDetailScreen> createState() =>
      _CatalogDetailScreenState();
}

class _CatalogDetailScreenState extends ConsumerState<CatalogDetailScreen> {
  late final CatalogDetailController _controller;

  @override
  void initState() {
    super.initState();
    _controller = CatalogDetailController(
      ref.read(catalogRepositoryProvider),
      widget.listingId,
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
      appBar: AppBar(
        title: Text(context.l10n.detailTitle),
        actions: [
          if (_controller.detail case final detail?)
            CatalogShareAction(
              detail: detail,
              linkBuilder: CatalogListingLink(
                ref.read(appEnvironmentProvider).publicSiteUri,
              ),
              sharer: ref.read(contentSharerProvider),
            ),
        ],
      ),
      body: SafeArea(child: _body()),
    );
  }

  Widget _body() {
    if (_controller.loading) return const CatalogDetailSkeleton();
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
    final detail = _controller.detail;
    if (detail == null) return const SizedBox.shrink();
    return RefreshIndicator(
      onRefresh: _controller.load,
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverToBoxAdapter(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  maxWidth: AppSizes.contentMaxWidth,
                ),
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  child: _DetailContent(
                    detail: detail,
                    repository: ref.read(catalogRepositoryProvider),
                    phoneDialer: ref.read(phoneDialerProvider),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DetailContent extends StatelessWidget {
  const _DetailContent({
    required this.detail,
    required this.repository,
    required this.phoneDialer,
  });

  final CatalogDetail detail;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;

  @override
  Widget build(BuildContext context) {
    final price = detail.price == null
        ? context.l10n.catalogPriceOnRequest
        : '${NumberFormat.decimalPattern(context.l10n.localeName).format(detail.price)} ${detail.currency ?? ''}'
              .trim();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        CatalogMediaGallery(media: detail.media),
        const SizedBox(height: AppSpacing.lg),
        Text(detail.title, style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: AppSpacing.xs),
        Text(
          price,
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
            color: Theme.of(context).colorScheme.primary,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: AppSpacing.sm),
        CatalogDetailHighlights(detail: detail),
        const SizedBox(height: AppSpacing.sm),
        Wrap(
          spacing: AppSpacing.md,
          runSpacing: AppSpacing.xs,
          children: [
            if (detail.viewCount != null)
              _MetaRow(
                icon: Icons.visibility_outlined,
                text: context.l10n.detailViewCount(detail.viewCount!),
              ),
            if (detail.forParts)
              _MetaRow(
                icon: Icons.warning_amber_outlined,
                text: context.l10n.detailForPartsWarning,
                color: Theme.of(context).colorScheme.error,
              ),
            if (detail.createdAt != null)
              _MetaRow(
                icon: Icons.calendar_today_outlined,
                text:
                    '${context.l10n.detailPublishedAt}: '
                    '${DateFormat.yMMMd(context.l10n.localeName).format(detail.createdAt!)}',
              ),
          ],
        ),
        const SizedBox(height: AppSpacing.lg),
        CatalogContactActions(
          listingId: detail.id,
          repository: repository,
          phoneDialer: phoneDialer,
        ),
        const SizedBox(height: AppSpacing.sm),
        InquiryStartButton(listingId: detail.id),
        const SizedBox(height: AppSpacing.lg),
        CatalogDetailSpecifications(detail: detail),
        const SizedBox(height: AppSpacing.lg),
        CatalogDetailSection(
          title: context.l10n.detailDescription,
          child: Text(
            detail.description?.trim().isNotEmpty ?? false
                ? detail.description!.trim()
                : context.l10n.detailNoDescription,
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        CatalogDetailExtras(extras: detail.extras),
        if (detail.dealerName?.isNotEmpty ?? false) ...[
          const SizedBox(height: AppSpacing.lg),
          CatalogDetailSection(
            title: context.l10n.detailSeller,
            child: Row(
              children: [
                Flexible(child: Text(detail.dealerName!)),
                if (detail.dealerVerified) ...[
                  const SizedBox(width: AppSpacing.xs),
                  Tooltip(
                    message: context.l10n.detailVerifiedDealer,
                    child: Icon(
                      Icons.verified,
                      color: Theme.of(context).colorScheme.primary,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
        const SizedBox(height: AppSpacing.xxl),
      ],
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({required this.icon, required this.text, this.color});

  final IconData icon;
  final String text;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final effectiveColor =
        color ?? Theme.of(context).colorScheme.onSurfaceVariant;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 16, color: effectiveColor),
        const SizedBox(width: AppSpacing.xxs),
        Text(
          text,
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: effectiveColor),
        ),
      ],
    );
  }
}
