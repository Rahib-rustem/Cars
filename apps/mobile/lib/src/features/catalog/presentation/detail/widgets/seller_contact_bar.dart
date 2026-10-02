import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/platform/whatsapp_launcher.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_contact_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/contact_bar_action_button.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_avatar.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_info_sheet.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_message_sheet.dart';

/// Mobile equivalent of web's SellerContactBar.tsx — the Scaffold's bottomNavigationBar for
/// a PRIVATE seller's listing. Tap the identity row → SellerInfoSheet (full contact-method
/// choice, incl. WhatsApp); tap Zəng et/Mesaj → direct action, no intermediate sheet
/// (istifadəçi: "alt fixed paneldə butonlara basdıqda birbaşa zəng və ya mesaj açılır").
class SellerContactBar extends ConsumerStatefulWidget {
  const SellerContactBar({
    required this.listingId,
    required this.listingTitle,
    required this.sellerName,
    required this.repository,
    required this.phoneDialer,
    required this.whatsappLauncher,
    required this.listingUri,
    this.location,
    this.memberSince,
    this.activeListingCount,
    super.key,
  });

  final int listingId;
  final String listingTitle;
  final String sellerName;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;
  final WhatsAppLauncher whatsappLauncher;
  final Uri listingUri;
  final String? location;
  final DateTime? memberSince;
  final int? activeListingCount;

  @override
  ConsumerState<SellerContactBar> createState() => _SellerContactBarState();
}

class _SellerContactBarState extends ConsumerState<SellerContactBar> {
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

  Future<String?> _reveal() async {
    if (_controller.phone == null) await _controller.reveal();
    return _controller.phone;
  }

  Future<void> _call() async {
    final phone = await _reveal();
    if (phone == null || !mounted) return;
    final opened = await widget.phoneDialer.call(phone);
    if (!opened && mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(context.l10n.detailPhoneCallError)));
    }
  }

  Future<void> _whatsApp() async {
    final phone = await _reveal();
    if (phone == null || !mounted) return;
    final opened = await widget.whatsappLauncher.open(
      phone: phone,
      message:
          'Salam! Avtoline-da yerləşdirilmiş “${widget.listingTitle}” avtomobili haqqında ətraflı məlumat almaq istəyirəm.\n\nElan: ${widget.listingUri}',
    );
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('WhatsApp-ı açmaq mümkün olmadı.')),
      );
    }
  }

  Future<void> _message() => openSellerMessageSheet(
    context,
    ref,
    listingId: widget.listingId,
    listingTitle: widget.listingTitle,
    sellerName: widget.sellerName,
  );

  void _showInfo() {
    showSellerInfoSheet(
      context,
      sellerName: widget.sellerName,
      location: widget.location,
      memberSince: widget.memberSince,
      activeListingCount: widget.activeListingCount,
      onCall: () => unawaited(_call()),
      onWhatsApp: () => unawaited(_whatsApp()),
    );
  }

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Material(
          // A resting background (not just a ripple-on-press) is what makes
          // this row read as tappable, not plain text — istifadəçi: "user
          // klikable olduğu hiss olunmur". AppColors.canvas (not
          // surfaceContainerLowest) because this bar sits on a white
          // background (colors.surface), and surfaceContainerLowest resolves
          // too close to white to read as a distinct card — same #F9FAFB
          // gray-50 web uses for visible contrast.
          color: AppColors.canvas,
          borderRadius: BorderRadius.circular(AppRadii.md),
          child: InkWell(
            onTap: _showInfo,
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
                  SellerAvatar(name: widget.sellerName, size: 36),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          widget.sellerName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleSmall
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Flexible(
                              child: Text(
                                context.l10n.detailSellerDetails,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.bodySmall
                                    ?.copyWith(
                                      color: Theme.of(
                                        context,
                                      ).colorScheme.onSurfaceVariant,
                                    ),
                              ),
                            ),
                            Icon(
                              Icons.chevron_right,
                              size: 14,
                              color: Theme.of(
                                context,
                              ).colorScheme.onSurfaceVariant,
                            ),
                          ],
                        ),
                      ],
                    ),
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
