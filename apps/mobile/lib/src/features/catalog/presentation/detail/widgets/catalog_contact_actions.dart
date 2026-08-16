import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_contact_controller.dart';

class CatalogContactActions extends StatefulWidget {
  const CatalogContactActions({
    required this.listingId,
    required this.repository,
    required this.phoneDialer,
    super.key,
  });

  final int listingId;
  final CatalogRepository repository;
  final PhoneDialer phoneDialer;

  @override
  State<CatalogContactActions> createState() => _CatalogContactActionsState();
}

class _CatalogContactActionsState extends State<CatalogContactActions> {
  late final CatalogContactController _controller;

  @override
  void initState() {
    super.initState();
    _controller = CatalogContactController(widget.repository, widget.listingId)
      ..addListener(_refresh);
  }

  void _refresh() {
    if (!mounted) return;
    setState(() {});
    final failure = _controller.takeFailure();
    if (failure != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_failureMessage(failure))));
      });
    }
  }

  String _failureMessage(AppFailure failure) {
    if (failure.code == 'car.contact_reveal_rate_limit') {
      return context.l10n.detailPhoneRateLimited;
    }
    if (failure is NetworkFailure) return context.l10n.catalogOfflineTitle;
    return context.l10n.detailPhoneError;
  }

  Future<void> _onPressed() async {
    final phone = _controller.phone;
    if (phone == null) {
      await _controller.reveal();
      return;
    }
    final opened = await widget.phoneDialer.call(phone);
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.detailPhoneCallError)),
      );
    }
  }

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final phone = _controller.phone;
    return SizedBox(
      width: double.infinity,
      child: FilledButton.icon(
        onPressed: _controller.loading ? null : _onPressed,
        icon: _controller.loading
            ? const SizedBox.square(
                dimension: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Icon(Icons.phone_outlined),
        label: Text(
          phone == null
              ? context.l10n.detailRevealPhone
              : context.l10n.detailCallPhone(phone),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ),
    );
  }
}
