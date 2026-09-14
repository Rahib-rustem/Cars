import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/platform/content_sharer.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/platform/whatsapp_launcher.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_share_action.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_detail_sections.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_similar_listings.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_whatsapp_action.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price_row_view.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/order_listing_badge.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_contact_actions.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_report_action.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_media_gallery.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_info_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:avtoline_mobile/src/core/datetime/listing_posted_time.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';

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
    final detail = _controller.detail;
    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        // A touch shorter than the default 44 so the back/favorite/share chips
        // ride closer to the status bar instead of floating mid-gallery.
        toolbarHeight: 38,
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.transparent,
        elevation: 0,
        leadingWidth: 52,
        leading: Padding(
          padding: const EdgeInsets.only(left: AppSpacing.sm),
          child: _GalleryActionSurface(
            child: IconButton(
              tooltip: MaterialLocalizations.of(context).backButtonTooltip,
              onPressed: () => Navigator.maybePop(context),
              iconSize: 14,
              style: IconButton.styleFrom(
                minimumSize: const Size.square(26),
                padding: EdgeInsets.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              icon: const Icon(Icons.arrow_back_ios_new_rounded),
            ),
          ),
        ),
        actions: [
          if (_controller.detail case final detail?) ...[
            _GalleryActionSurface(
              child: FavoriteButton(listingId: detail.id, galleryOverlay: true),
            ),
            const SizedBox(width: AppSpacing.xs),
            _GalleryActionSurface(
              child: CatalogShareAction(
                detail: detail,
                linkBuilder: CatalogListingLink(
                  ref.read(appEnvironmentProvider).publicSiteUri,
                ),
                sharer: ref.read(contentSharerProvider),
                compact: true,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
          ],
        ],
      ),
      body: SafeArea(top: false, child: _body()),
      bottomNavigationBar: detail == null || detail.isSold
          ? null
          : _MobileContactBar(
              detail: detail,
              repository: ref.read(catalogRepositoryProvider),
              phoneDialer: ref.read(phoneDialerProvider),
              whatsappLauncher: ref.read(whatsappLauncherProvider),
              listingUri: CatalogListingLink(
                ref.read(appEnvironmentProvider).publicSiteUri,
              ).forDetail(detail),
            ),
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
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.md,
                    0,
                    AppSpacing.md,
                    AppSpacing.md,
                  ),
                  child: _DetailContent(
                    detail: detail,
                    config:
                        ref.watch(catalogConfigProvider).value ??
                        const CatalogConfig.fallback(),
                    repository: ref.read(catalogRepositoryProvider),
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
    required this.config,
    required this.repository,
    required this.dealerRepository,
  });

  final CatalogDetail detail;
  final CatalogConfig config;
  final CatalogRepository repository;
  final DealerRepository dealerRepository;

  @override
  Widget build(BuildContext context) {
    final priceRow = buildListingCardPriceRow(
      price: detail.price,
      currency: detail.currency,
      availableByOrder: detail.availableByOrder,
      orderListingsEnabled: config.effectiveOrderListingsEnabled,
      approxAzn: context.l10n.catalogPriceApproxAzn,
      onRequestLabel: context.l10n.catalogPriceOnRequest,
    );
    final isApprox = priceRow?.isApprox ?? false;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: MediaQuery.sizeOf(context).width * 3 / 4,
          child: OverflowBox(
            maxWidth: MediaQuery.sizeOf(context).width,
            maxHeight: MediaQuery.sizeOf(context).width * 3 / 4,
            child: SizedBox(
              width: MediaQuery.sizeOf(context).width,
              height: MediaQuery.sizeOf(context).width * 3 / 4,
              child: Stack(
                children: [
                  detail.isSold
                      ? ColorFiltered(
                          colorFilter: const ColorFilter.matrix(
                            _greyscaleMatrix,
                          ),
                          child: CatalogMediaGallery(
                            media: detail.media,
                            aspectRatio: 4 / 3,
                            borderRadius: 0,
                          ),
                        )
                      : CatalogMediaGallery(
                          media: detail.media,
                          aspectRatio: 4 / 3,
                          borderRadius: 0,
                        ),
                  if (config.effectiveOrderListingsEnabled &&
                      detail.availableByOrder)
                    const Positioned(
                      bottom: AppSpacing.sm,
                      left: AppSpacing.sm,
                      child: OrderListingBadge(
                        style: OrderListingBadgeStyle.gallery,
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.xs),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      _listingTitle(context, detail),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  if (detail.hasHit) ...[
                    const SizedBox(width: AppSpacing.xxs),
                    Tooltip(
                      message: context.l10n.detailAccidentDamaged,
                      triggerMode: TooltipTriggerMode.tap,
                      child: SizedBox.square(
                        dimension: 28,
                        child: Icon(
                          Icons.car_crash_outlined,
                          size: 17,
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.xs),
            // Matches mobile web: the tag hugs its own width (shrink-wrap) so the
            // title's Expanded keeps the rest of the row; a huge price clips at
            // the edge rather than throwing an overflow.
            UnconstrainedBox(
              clipBehavior: Clip.hardEdge,
              child: Transform.translate(
                offset: const Offset(AppSpacing.md, -AppSpacing.xs),
                child: _DetailPriceRow(
                  detail: detail,
                  priceRow: priceRow,
                  isApprox: isApprox,
                  colors: Theme.of(context).colorScheme,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.xs),
        _DetailMetaRow(detail: detail),
        if (detail.isSold) ...[
          const SizedBox(height: AppSpacing.sm),
          _SoldBanner(),
        ],
        if (detail.forParts) ...[
          const SizedBox(height: AppSpacing.xs),
          _MetaRow(
            icon: Icons.warning_amber_outlined,
            text: context.l10n.detailForPartsWarning,
            color: Theme.of(context).colorScheme.error,
          ),
        ],
        const SizedBox(height: AppSpacing.sm),
        _PriceSellerCard(detail: detail),
        if (detail.dealerSlug?.trim().isNotEmpty ?? false)
          const SizedBox(height: AppSpacing.sm),
        if (detail.dealerSlug?.trim().isNotEmpty ?? false)
          _SellerDealerCard(
            slug: detail.dealerSlug!.trim(),
            official: detail.isOfficial,
            repository: dealerRepository,
          ),
        Align(
          alignment: Alignment.centerRight,
          child: CatalogReportAction(listingId: detail.id),
        ),
        if (detail.isSold) ...[
          const SizedBox(height: AppSpacing.sm),
          _MetaRow(
            icon: Icons.block,
            text: context.l10n.detailSoldContactUnavailable,
          ),
        ],
        const SizedBox(height: AppSpacing.sm),
        CatalogDetailSpecifications(detail: detail),
        if (detail.description?.trim().isNotEmpty ?? false) ...[
          const SizedBox(height: AppSpacing.sm),
          CatalogDetailSection(
            title: context.l10n.detailDescription,
            child: Text(detail.description!.trim()),
          ),
        ],
        if (detail.extras.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.sm),
          CatalogDetailExtras(extras: detail.extras),
        ],
        const SizedBox(height: AppSpacing.sm),
        CatalogSimilarListings(detail: detail, repository: repository),
        const SizedBox(height: AppSpacing.md),
      ],
    );
  }

  String _listingTitle(BuildContext context, CatalogDetail detail) {
    final parts = <String>[detail.title];
    if (detail.engineSize case final engineSize?) {
      parts.add('${(engineSize / 1000).toStringAsFixed(1)} L');
    }
    if (detail.year case final year?) {
      parts.add('$year ${context.l10n.detailYearSuffix}');
    }
    if (detail.mileage case final mileage?) {
      parts.add('${_groupDigits(mileage)} ${context.l10n.detailKmUnit}');
    }
    return parts.where((part) => part.trim().isNotEmpty).join(', ');
  }

  String _groupDigits(num value) => value
      .abs()
      .truncate()
      .toString()
      .replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => '\u00a0');
}

class _DetailPriceRow extends StatelessWidget {
  const _DetailPriceRow({
    required this.detail,
    required this.priceRow,
    required this.isApprox,
    required this.colors,
  });

  final CatalogDetail detail;
  final ListingCardPriceRowData? priceRow;
  final bool isApprox;
  final ColorScheme colors;

  Widget _tag(Widget child) => ClipPath(
    clipper: const _PriceTagClipper(),
    child: ColoredBox(
      color: colors.primary,
      child: Padding(
        // Mobile web's tag padding (pl-6 pr-5 py-3).
        padding: const EdgeInsets.fromLTRB(24, 12, 20, 12),
        child: child,
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    if (isApprox && !detail.isSold && priceRow != null) {
      return Tooltip(
        message: context.l10n.detailEstimatedPrice,
        triggerMode: TooltipTriggerMode.tap,
        child: _tag(
          ListingCardPriceRowView(
            row: priceRow!,
            primaryStyle: Theme.of(context).textTheme.headlineSmall?.copyWith(
              color: colors.onPrimary,
              fontWeight: FontWeight.w800,
            ),
            foreignStyle: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: colors.onPrimary.withValues(alpha: 0.86),
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      );
    }
    if (priceRow != null) {
      return _tag(
        ListingCardPriceRowView(
          row: priceRow!,
          primaryStyle: Theme.of(context).textTheme.headlineSmall?.copyWith(
            color: colors.onPrimary,
            fontWeight: FontWeight.w800,
            decoration: detail.isSold ? TextDecoration.lineThrough : null,
            decorationColor: colors.onPrimary,
          ),
          foreignStyle: Theme.of(context).textTheme.bodyMedium?.copyWith(
            color: colors.onPrimary.withValues(alpha: 0.86),
            fontWeight: FontWeight.w600,
          ),
        ),
      );
    }
    return _tag(
      Text(
        context.l10n.catalogPriceOnRequest,
        style: Theme.of(context).textTheme.headlineSmall?.copyWith(
          color: colors.onPrimary,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}

class _PriceTagClipper extends CustomClipper<Path> {
  const _PriceTagClipper();

  @override
  Path getClip(Size size) => Path()
    ..moveTo(14, 0)
    ..lineTo(size.width, 0)
    ..lineTo(size.width, size.height)
    ..lineTo(0, size.height)
    ..close();

  @override
  bool shouldReclip(covariant _PriceTagClipper oldClipper) => false;
}

class _PriceSellerCard extends StatelessWidget {
  const _PriceSellerCard({required this.detail});

  final CatalogDetail detail;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final isDealer = detail.dealerSlug?.trim().isNotEmpty ?? false;
    final hasHighlights =
        detail.creditAvailable || detail.barterPossible || detail.vinVerified;
    if (isDealer && !hasHighlights) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.sm,
        AppSpacing.md,
        AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: colors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(AppRadii.lg),
        border: Border.all(
          color: colors.outlineVariant.withValues(alpha: 0.72),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (!isDealer)
            Row(
              children: [
                Expanded(
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 16,
                        backgroundColor: colors.surfaceContainerHigh,
                        child: Icon(
                          Icons.person_outline,
                          size: 18,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(width: AppSpacing.xs),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    detail.sellerDisplayName ??
                                        context
                                            .l10n
                                            .detailSellerPrivateFallback,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleSmall
                                        ?.copyWith(fontWeight: FontWeight.w700),
                                  ),
                                ),
                                if (detail.isOfficial) ...[
                                  const SizedBox(width: AppSpacing.xxs),
                                  Icon(
                                    Icons.verified,
                                    size: 15,
                                    color: colors.primary,
                                  ),
                                ],
                              ],
                            ),
                            if (detail.location?.trim().isNotEmpty ??
                                false) ...[
                              const SizedBox(height: 1),
                              Row(
                                children: [
                                  Icon(
                                    Icons.location_on_outlined,
                                    size: 14,
                                    color: colors.onSurfaceVariant,
                                  ),
                                  const SizedBox(width: AppSpacing.xxs),
                                  Expanded(
                                    child: Text(
                                      detail.location!.trim(),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: Theme.of(context)
                                          .textTheme
                                          .bodySmall
                                          ?.copyWith(
                                            color: colors.onSurfaceVariant,
                                          ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          if (hasHighlights) ...[
            const SizedBox(height: AppSpacing.xs),
            CatalogDetailHighlights(detail: detail),
          ],
        ],
      ),
    );
  }
}

class _MobileContactBar extends StatelessWidget {
  const _MobileContactBar({
    required this.detail,
    required this.repository,
    required this.phoneDialer,
    required this.whatsappLauncher,
    required this.listingUri,
  });

  final CatalogDetail detail;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;
  final WhatsAppLauncher whatsappLauncher;
  final Uri listingUri;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: colors.surface,
        border: Border(
          top: BorderSide(color: colors.outlineVariant.withValues(alpha: 0.72)),
        ),
        boxShadow: [
          BoxShadow(
            color: colors.shadow.withValues(alpha: 0.055),
            blurRadius: 12,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            children: [
              Expanded(
                child: CatalogContactActions(
                  listingId: detail.id,
                  repository: repository,
                  phoneDialer: phoneDialer,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: CatalogWhatsAppAction(
                  listingId: detail.id,
                  listingTitle: [detail.year, detail.make, detail.model]
                      .where(
                        (value) => value != null && '$value'.trim().isNotEmpty,
                      )
                      .join(' '),
                  listingUri: listingUri,
                  repository: repository,
                  launcher: whatsappLauncher,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Fetches the dealer's public profile (needed for the compact card's
/// logo/address — not carried on the listing itself, same reason web's
/// SalonInfoCard does its own separate getDealer(slug) call) and shows it
/// as a tappable card through to the dealer's own page. Hidden when the
/// profile is unavailable, matching web's getDealer() → null gate.
class _SellerDealerCard extends StatefulWidget {
  const _SellerDealerCard({
    required this.slug,
    required this.official,
    required this.repository,
  });

  final String slug;
  final bool official;
  final DealerRepository repository;

  @override
  State<_SellerDealerCard> createState() => _SellerDealerCardState();
}

class _SellerDealerCardState extends State<_SellerDealerCard> {
  DealerProfile? _profile;
  bool _loadFinished = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final result = await widget.repository.getProfile(widget.slug);
    if (!mounted) return;
    setState(() {
      _loadFinished = true;
      if (result case Success(value: final profile)) {
        _profile = profile;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (!_loadFinished || _profile == null) return const SizedBox.shrink();
    final profile = _profile!;
    return DealerInfoCard(
      companyName: profile.companyName,
      tagline: profile.tagline,
      description: profile.description,
      official: widget.official || profile.officialRepresentative,
      logoUrl: profile.logoUrl,
      address: profile.address,
      city: profile.city,
      onTap: () => DealerDetailRoute(slug: profile.slug).push(context),
    );
  }
}

class _GalleryActionSurface extends StatelessWidget {
  const _GalleryActionSurface({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: 34,
    child: Center(
      child: Material(
        color: Theme.of(context).colorScheme.surface.withValues(alpha: 0.94),
        elevation: 1.5,
        shadowColor: Colors.black26,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: SizedBox.square(dimension: 28, child: child),
      ),
    ),
  );
}

/// Quiet metadata below the gallery keeps the photo controls uncluttered.
class _DetailMetaRow extends StatelessWidget {
  const _DetailMetaRow({required this.detail});

  final CatalogDetail detail;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Expanded(
          child: Row(
            children: [
              if (detail.viewCount != null) ...[
                Icon(
                  Icons.visibility_outlined,
                  size: 15,
                  color: colors.onSurfaceVariant,
                ),
                const SizedBox(width: AppSpacing.xxs),
                Text(
                  '${detail.viewCount}',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ],
              if (detail.viewCount != null && detail.createdAt != null)
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: AppSpacing.xs),
                  child: Text('·'),
                ),
              if (detail.createdAt != null)
                Flexible(
                  child: Text(
                    formatListingPostedTime(context.l10n, detail.createdAt!),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ),
            ],
          ),
        ),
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
  0.2126,
  0.7152,
  0.0722,
  0,
  0,
  0.2126,
  0.7152,
  0.0722,
  0,
  0,
  0.2126,
  0.7152,
  0.0722,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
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
