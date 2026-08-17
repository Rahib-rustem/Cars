import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/platform/content_sharer.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_share_action.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_detail_sections.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_similar_listings.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_contact_actions.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_media_gallery.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_info_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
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
                    dealerRepository: ref.read(dealerRepositoryProvider),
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
    required this.dealerRepository,
  });

  final CatalogDetail detail;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;
  final DealerRepository dealerRepository;

  @override
  Widget build(BuildContext context) {
    final price = detail.price == null
        ? context.l10n.catalogPriceOnRequest
        : '${NumberFormat.decimalPattern(context.l10n.localeName).format(detail.price)} ${detail.currency ?? ''}'
              .trim();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Stack(
          children: [
            detail.isSold
                ? ColorFiltered(
                    colorFilter: const ColorFilter.matrix(_greyscaleMatrix),
                    child: CatalogMediaGallery(media: detail.media),
                  )
                : CatalogMediaGallery(media: detail.media),
            if (detail.viewCount != null || detail.createdAt != null)
              Positioned(
                top: AppSpacing.sm,
                left: AppSpacing.sm,
                child: _GalleryMetaOverlay(detail: detail),
              ),
          ],
        ),
        if (detail.isSold) ...[
          const SizedBox(height: AppSpacing.sm),
          _SoldBanner(),
        ],
        const SizedBox(height: AppSpacing.sm),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Text(
                detail.title,
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Text(
              price,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                color: detail.isSold
                    ? Theme.of(context).colorScheme.onSurfaceVariant
                    : Theme.of(context).colorScheme.primary,
                fontWeight: FontWeight.w700,
                decoration: detail.isSold ? TextDecoration.lineThrough : null,
              ),
            ),
          ],
        ),
        if (detail.forParts) ...[
          const SizedBox(height: AppSpacing.xs),
          _MetaRow(
            icon: Icons.warning_amber_outlined,
            text: context.l10n.detailForPartsWarning,
            color: Theme.of(context).colorScheme.error,
          ),
        ],
        const SizedBox(height: AppSpacing.sm),
        CatalogDetailHighlights(detail: detail),
        const SizedBox(height: AppSpacing.md),
        // Who's selling comes before the contact/inquiry actions right
        // below it — a buyer deciding whether to reach out wants to know
        // who they'd be contacting first, not after scrolling past specs.
        // No "Satıcı" section label — the name/card alone is self-
        // explanatory here, for a private seller, a dealer, or an importer.
        if (detail.dealerSlug?.trim().isNotEmpty ?? false)
          _SellerDealerCard(
            slug: detail.dealerSlug!.trim(),
            fallbackName: detail.sellerDisplayName ??
                context.l10n.detailSellerPrivateFallback,
            verified: detail.dealerVerified,
            repository: dealerRepository,
          )
        else
          Row(
            children: [
              Flexible(
                child: Text(
                  detail.sellerDisplayName ??
                      context.l10n.detailSellerPrivateFallback,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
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
        const SizedBox(height: AppSpacing.md),
        if (detail.isSold)
          _MetaRow(
            icon: Icons.block,
            text: context.l10n.detailSoldContactUnavailable,
          )
        else
          Row(
            children: [
              Expanded(
                child: CatalogContactActions(
                  listingId: detail.id,
                  repository: repository,
                  phoneDialer: phoneDialer,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(child: InquiryStartButton(listingId: detail.id)),
            ],
          ),
        const SizedBox(height: AppSpacing.md),
        CatalogDetailSpecifications(detail: detail),
        const SizedBox(height: AppSpacing.md),
        CatalogDetailSection(
          title: context.l10n.detailDescription,
          child: Text(
            detail.description?.trim().isNotEmpty ?? false
                ? detail.description!.trim()
                : context.l10n.detailNoDescription,
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        CatalogDetailExtras(extras: detail.extras),
        const SizedBox(height: AppSpacing.md),
        CatalogSimilarListings(detail: detail, repository: repository),
        const SizedBox(height: AppSpacing.xxl),
      ],
    );
  }
}

/// Fetches the dealer's public profile (needed for the compact card's
/// logo/address — not carried on the listing itself, same reason web's
/// SalonInfoCard does its own separate getDealer(slug) call) and shows it
/// as a tappable card through to the dealer's own page. Falls back to the
/// plain seller name while loading or if the fetch fails, rather than
/// blocking the whole listing page on a secondary request.
class _SellerDealerCard extends StatefulWidget {
  const _SellerDealerCard({
    required this.slug,
    required this.fallbackName,
    required this.verified,
    required this.repository,
  });

  final String slug;
  final String fallbackName;
  final bool verified;
  final DealerRepository repository;

  @override
  State<_SellerDealerCard> createState() => _SellerDealerCardState();
}

class _SellerDealerCardState extends State<_SellerDealerCard> {
  DealerProfile? _profile;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final result = await widget.repository.getProfile(widget.slug);
    if (!mounted) return;
    if (result case Success(value: final profile)) {
      setState(() => _profile = profile);
    }
  }

  @override
  Widget build(BuildContext context) {
    final profile = _profile;
    if (profile == null) {
      return Row(
        children: [
          Flexible(
            child: Text(
              widget.fallbackName,
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),
          if (widget.verified) ...[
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
      );
    }
    return DealerInfoCard(
      companyName: profile.companyName,
      verified: profile.verified,
      logoUrl: profile.logoUrl,
      address: profile.address,
      city: profile.city,
      onTap: () => DealerDetailRoute(slug: profile.slug).push(context),
    );
  }
}

/// View-count and published date+time, overlaid at the top-left of the
/// hero image as one pill — a deliberate departure from web (which shows
/// these as plain sidebar text), requested explicitly so they read at a
/// glance without scrolling past the gallery.
class _GalleryMetaOverlay extends StatelessWidget {
  const _GalleryMetaOverlay({required this.detail});

  final CatalogDetail detail;

  @override
  Widget build(BuildContext context) {
    return GalleryOverlayPill(
      label: [
        if (detail.viewCount != null) '${detail.viewCount}',
        if (detail.createdAt != null)
          _relativeDate(context, detail.createdAt!),
      ].join('  •  '),
      icon: detail.viewCount != null ? Icons.visibility_outlined : null,
    );
  }

  /// turbo.az-style: "Bu gün, 14:32" / "Dünən, 14:32" for the last two
  /// calendar days, otherwise a concrete date — always with the time.
  String _relativeDate(BuildContext context, DateTime date) {
    final locale = context.l10n.localeName;
    final time = DateFormat.Hm(locale).format(date);
    final now = DateTime.now();
    final daysAgo = DateTime(
      now.year,
      now.month,
      now.day,
    ).difference(DateTime(date.year, date.month, date.day)).inDays;
    final day = switch (daysAgo) {
      0 => context.l10n.dateToday,
      1 => context.l10n.dateYesterday,
      _ => DateFormat.MMMd(locale).format(date),
    };
    return '$day, $time';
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
        Flexible(
          child: Text(
            text,
            style: Theme.of(
              context,
            ).textTheme.bodySmall?.copyWith(color: effectiveColor),
          ),
        ),
      ],
    );
  }
}

/// Standard luminance-preserving greyscale matrix — used on the gallery so
/// a sold listing's photos read as "archived", not as a live, biddable car.
const _greyscaleMatrix = <double>[
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
];

/// A sold listing stays visible (matches web) but must never read as
/// buyable — this banner is the first thing under the gallery, before a
/// buyer even reaches the price or contact actions.
class _SoldBanner extends StatelessWidget {
  const _SoldBanner();

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: colors.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppRadii.sm),
        border: Border.all(color: colors.outlineVariant),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.sell_outlined, size: 18, color: colors.onSurfaceVariant),
          const SizedBox(width: AppSpacing.xs),
          Text(
            context.l10n.detailSoldBanner,
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
              color: colors.onSurfaceVariant,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
