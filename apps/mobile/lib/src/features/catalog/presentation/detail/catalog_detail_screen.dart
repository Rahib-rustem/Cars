import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/money/usd_azn.dart';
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
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_start_button.dart';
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
      appBar: AppBar(
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: Text(
                context.l10n.detailTitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(
                  context,
                ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
              ),
            ),
            if (_controller.detail case final detail?) ...[
              const SizedBox(width: AppSpacing.xs),
              _ListingIdChip(listingId: detail.id),
            ],
          ],
        ),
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
      bottomNavigationBar: detail == null || detail.isSold
          ? null
          : _MobileContactBar(
              detail: detail,
              repository: ref.read(catalogRepositoryProvider),
              phoneDialer: ref.read(phoneDialerProvider),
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
                    AppSpacing.xxs,
                    AppSpacing.md,
                    AppSpacing.md,
                  ),
                  child: _DetailContent(
                    detail: detail,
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
    required this.repository,
    required this.dealerRepository,
  });

  final CatalogDetail detail;
  final CatalogRepository repository;
  final DealerRepository dealerRepository;

  @override
  Widget build(BuildContext context) {
    final format = NumberFormat.decimalPattern(context.l10n.localeName);
    final foreignPosted = isForeignCurrency(detail.currency) && detail.price != null;
    final convertedAzn = foreignPosted ? foreignToAzn(detail.price!, detail.currency) : null;
    final isApprox = (foreignPosted || detail.availableByOrder) && detail.price != null;
    final price = detail.price == null
        ? context.l10n.catalogPriceOnRequest
        : isApprox
        ? '≈ ${format.format(convertedAzn ?? detail.price!)} ₼'
        : '${format.format(detail.price)} ${_currencySymbol(detail.currency)}'
              .trim();
    final originalPrice = foreignPosted
        ? '${format.format(detail.price)} ${detail.currency ?? ''}'.trim()
        : null;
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
            if (detail.availableByOrder)
              Positioned(
                bottom: AppSpacing.sm,
                left: AppSpacing.sm,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.xs,
                    vertical: AppSpacing.xxs,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFF7C3AED).withValues(alpha: 0.9),
                    borderRadius: BorderRadius.circular(AppRadii.sm),
                  ),
                  child: Text(
                    context.l10n.catalogBadgeAvailableByOrder,
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ),
              ),
            Positioned(
              top: AppSpacing.sm,
              right: AppSpacing.sm,
              child: FavoriteButton(listingId: detail.id, galleryOverlay: true),
            ),
          ],
        ),
        if (detail.isSold) ...[
          const SizedBox(height: AppSpacing.sm),
          _SoldBanner(),
        ],
        const SizedBox(height: AppSpacing.sm),
        Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              child: Text(
                _listingTitle(context, detail),
                style: Theme.of(
                  context,
                ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            if (detail.hasHit) ...[
              const SizedBox(width: AppSpacing.xs),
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
        if (detail.forParts) ...[
          const SizedBox(height: AppSpacing.xs),
          _MetaRow(
            icon: Icons.warning_amber_outlined,
            text: context.l10n.detailForPartsWarning,
            color: Theme.of(context).colorScheme.error,
          ),
        ],
        const SizedBox(height: AppSpacing.sm),
        _PriceSellerCard(
          detail: detail,
          price: price,
          originalPrice: originalPrice,
          isApprox: isApprox,
        ),
        if (detail.dealerSlug?.trim().isNotEmpty ?? false)
          const SizedBox(height: AppSpacing.sm),
        if (detail.dealerSlug?.trim().isNotEmpty ?? false)
          _SellerDealerCard(
            slug: detail.dealerSlug!.trim(),
            fallbackName:
                detail.sellerDisplayName ??
                context.l10n.detailSellerPrivateFallback,
            official: detail.isOfficial,
            repository: dealerRepository,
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
        const SizedBox(height: AppSpacing.sm),
        const _SafetyNotice(),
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

  String _currencySymbol(String? currency) => switch (currency?.toUpperCase()) {
    null || 'AZN' => '₼',
    'USD' => r'$',
    'EUR' => '€',
    final code => code,
  };
}

class _ListingIdChip extends StatefulWidget {
  const _ListingIdChip({required this.listingId});

  final int listingId;

  @override
  State<_ListingIdChip> createState() => _ListingIdChipState();
}

class _ListingIdChipState extends State<_ListingIdChip> {
  bool _copied = false;

  Future<void> _copy() async {
    setState(() => _copied = true);
    await Clipboard.setData(ClipboardData(text: '${widget.listingId}'));
  }

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Text(
        context.l10n.detailListingIdShort(widget.listingId),
        style: Theme.of(context).textTheme.bodySmall?.copyWith(
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        ),
      ),
      Tooltip(
        message: _copied
            ? context.l10n.detailListingIdCopied
            : context.l10n.detailListingIdCopy,
        child: Semantics(
          button: true,
          label: _copied
              ? context.l10n.detailListingIdCopied
              : context.l10n.detailListingIdCopy,
          child: SizedBox.square(
            dimension: 28,
            child: InkResponse(
              radius: 14,
              onTap: _copy,
              child: Icon(
                _copied ? Icons.check : Icons.copy_outlined,
                size: 17,
              ),
            ),
          ),
        ),
      ),
    ],
  );
}

class _SafetyNotice extends StatelessWidget {
  const _SafetyNotice();

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final warningColor = colors.tertiary;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: warningColor.withValues(alpha: 0.07),
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(color: warningColor.withValues(alpha: 0.28)),
      ),
      child: Row(
        children: [
          Icon(Icons.warning_amber_rounded, size: 18, color: warningColor),
          const SizedBox(width: AppSpacing.xs),
          Expanded(
            child: Text(
              context.l10n.detailSafetyDepositWarning,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: colors.onSurfaceVariant,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PriceSellerCard extends StatelessWidget {
  const _PriceSellerCard({
    required this.detail,
    required this.price,
    this.originalPrice,
    this.isApprox = false,
  });

  final CatalogDetail detail;
  final String price;
  final String? originalPrice;
  final bool isApprox;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final isDealer = detail.dealerSlug?.trim().isNotEmpty ?? false;
    final hasHighlights =
        detail.creditAvailable || detail.barterPossible || detail.vinVerified;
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
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Expanded(
                flex: 4,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (detail.availableByOrder) ...[
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
                        decoration: BoxDecoration(
                          color: colors.secondaryContainer.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(AppRadii.sm),
                          border: Border.all(
                            color: colors.secondary.withValues(alpha: 0.15),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.schedule_rounded,
                              size: 12,
                              color: colors.secondary,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              context.l10n.catalogBadgeAvailableByOrder,
                              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                                fontSize: 11,
                                color: colors.secondary,
                              ),
                            ),
                            const SizedBox(width: 4),
                            Tooltip(
                              message: (detail.isOfficial || detail.dealerOfficialRepresentative)
                                  ? context.l10n.detailOfficialOrderNotice
                                  : context.l10n.detailOrderNotice,
                              triggerMode: TooltipTriggerMode.tap,
                              child: Icon(
                                Icons.info_outline_rounded,
                                size: 13,
                                color: colors.secondary.withValues(alpha: 0.8),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 3),
                    ],
                    if (isApprox && !detail.isSold) ...[
                      Tooltip(
                        message: context.l10n.detailEstimatedPrice,
                        triggerMode: TooltipTriggerMode.tap,
                        child: Text(
                          price,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                            color: colors.primary,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ] else ...[
                      Text(
                        price,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: detail.isSold ? colors.onSurfaceVariant : colors.primary,
                          fontWeight: FontWeight.w800,
                          decoration: detail.isSold ? TextDecoration.lineThrough : null,
                        ),
                      ),
                    ],
                    if (originalPrice != null) ...[
                      const SizedBox(height: 1),
                      Text(
                        originalPrice!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: colors.onSurfaceVariant,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              if (!isDealer) ...[
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  flex: 5,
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
  });

  final CatalogDetail detail;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;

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
                child: InquiryStartButton(
                  listingId: detail.id,
                  sellerName:
                      detail.sellerDisplayName ??
                      context.l10n.detailSellerPrivateFallback,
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
/// as a tappable card through to the dealer's own page. Falls back to the
/// plain seller name while loading or if the fetch fails, rather than
/// blocking the whole listing page on a secondary request.
class _SellerDealerCard extends StatefulWidget {
  const _SellerDealerCard({
    required this.slug,
    required this.fallbackName,
    required this.official,
    required this.repository,
  });

  final String slug;
  final String fallbackName;
  final bool official;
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
          if (widget.official) ...[
            const SizedBox(width: AppSpacing.xs),
            Tooltip(
              message: context.l10n.detailOfficialDistributor,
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
        if (detail.createdAt != null) _relativeDate(context, detail.createdAt!),
      ].join('  •  '),
      icon: detail.viewCount != null ? Icons.visibility_outlined : null,
    );
  }

  /// "Bu gün, 14:32" / "Dünən, 14:32" for the last two calendar days,
  /// otherwise a concrete date — always with the time.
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
