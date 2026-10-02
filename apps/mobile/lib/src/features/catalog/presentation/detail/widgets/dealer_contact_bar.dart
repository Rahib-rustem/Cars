import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_contact_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/contact_bar_action_button.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_message_sheet.dart';

/// Mobile equivalent of web's DealerContactBar.tsx — same Zəng et/Mesaj mechanics as
/// [SellerContactBar] (direct actions, no sheet), but the identity slot is the dealer's
/// logo+name and tapping it goes straight to the dealer's own full page instead of a mini
/// profile sheet — a dealer already has a real storefront (istifadəçi: "Avtosalonun loqosu
/// + şirkət adı olsun, klikləyəndə dilerin öz profilinə keçid olsun").
class DealerContactBar extends ConsumerStatefulWidget {
  const DealerContactBar({
    required this.listingId,
    required this.listingTitle,
    required this.dealerSlug,
    required this.dealerName,
    required this.repository,
    required this.phoneDialer,
    this.dealerLogoUrl,
    super.key,
  });

  final int listingId;
  final String listingTitle;
  final String dealerSlug;
  final String dealerName;
  final String? dealerLogoUrl;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;

  @override
  ConsumerState<DealerContactBar> createState() => _DealerContactBarState();
}

class _DealerContactBarState extends ConsumerState<DealerContactBar> {
  late final CatalogContactController _controller;

  @override
  void initState() {
    super.initState();
    _controller = CatalogContactController(widget.repository, widget.listingId)
      ..addListener(_refresh);
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _controller.removeListener(_refresh);
    _controller.dispose();
    super.dispose();
  }

  Future<void> _call() async {
    if (_controller.phone == null) await _controller.reveal();
    final phone = _controller.phone;
    if (phone == null || !mounted) return;
    final opened = await widget.phoneDialer.call(phone);
    if (!opened && mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(context.l10n.detailPhoneCallError)));
    }
  }

  Future<void> _message() => openSellerMessageSheet(
    context,
    ref,
    listingId: widget.listingId,
    listingTitle: widget.listingTitle,
    sellerName: widget.dealerName,
  );

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Material(
          // A resting background (not just a ripple-on-press) is what makes
          // this row read as tappable, not plain text — istifadəçi: "user
          // klikable olduğu hiss olunmur". AppColors.canvas, not
          // surfaceContainerLowest — see SellerContactBar for why.
          color: AppColors.canvas,
          borderRadius: BorderRadius.circular(AppRadii.md),
          child: InkWell(
            onTap: () =>
                DealerDetailRoute(slug: widget.dealerSlug).push(context),
            borderRadius: BorderRadius.circular(AppRadii.md),
            child: Padding(
              // vertical: 6, matching web's py-1.5 exactly (not AppSpacing.xs
              // = 8 — istifadəçi: "mobil appda fixed panel daha çox hündərdü").
              padding: const EdgeInsets.symmetric(
                vertical: 6,
                horizontal: AppSpacing.xs,
              ),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(AppRadii.sm),
                    child: SizedBox(
                      width: 36,
                      height: 36,
                      child: (widget.dealerLogoUrl?.trim().isNotEmpty ?? false)
                          ? AppNetworkImage(
                              url: widget.dealerLogoUrl,
                              memoryWidth: 72,
                            )
                          : ColoredBox(
                              color: Theme.of(
                                context,
                              ).colorScheme.surfaceContainerHighest,
                              child: Icon(
                                Icons.storefront_outlined,
                                size: 18,
                                color: Theme.of(
                                  context,
                                ).colorScheme.onSurfaceVariant,
                              ),
                            ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: Text(
                      widget.dealerName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  Icon(
                    Icons.chevron_right,
                    size: 14,
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
      const SizedBox(width: AppSpacing.xs),
      ContactBarActionButton(
        icon: Icons.call_outlined,
        label: context.l10n.detailCall,
        loading: _controller.loading,
        onPressed: _controller.loading ? null : () => unawaited(_call()),
      ),
      const SizedBox(width: AppSpacing.xs),
      ContactBarActionButton(
        icon: Icons.chat_bubble_outline,
        label: context.l10n.inquiriesMessageAction,
        color: AppColors.neutral,
        onPressed: () => unawaited(_message()),
      ),
    ],
  );
}
