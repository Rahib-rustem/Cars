import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/platform/whatsapp_launcher.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_contact_controller.dart';

const _whatsAppGreen = Color(0xFF25D366);

class CatalogWhatsAppAction extends StatefulWidget {
  const CatalogWhatsAppAction({
    required this.listingId,
    required this.listingTitle,
    required this.listingUri,
    required this.repository,
    required this.launcher,
    super.key,
  });

  final int listingId;
  final String listingTitle;
  final Uri listingUri;
  final CatalogRepository repository;
  final WhatsAppLauncher launcher;

  @override
  State<CatalogWhatsAppAction> createState() => _CatalogWhatsAppActionState();
}

class _CatalogWhatsAppActionState extends State<CatalogWhatsAppAction> {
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

  Future<void> _open() async {
    var phone = _controller.phone;
    if (phone == null) {
      await _controller.reveal();
      phone = _controller.phone;
    }
    if (phone == null || !mounted) return;
    final opened = await widget.launcher.open(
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

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    width: double.infinity,
    child: FilledButton.icon(
      onPressed: _controller.loading ? null : _open,
      style: FilledButton.styleFrom(
        backgroundColor: _whatsAppGreen,
        foregroundColor: Colors.white,
        disabledBackgroundColor: _whatsAppGreen.withValues(alpha: 0.55),
        disabledForegroundColor: Colors.white,
      ),
      icon: _controller.loading
          ? const SizedBox.square(
              dimension: 20,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: Colors.white,
              ),
            )
          : const _WhatsAppIcon(),
      label: const Text('WhatsApp'),
    ),
  );
}

class _WhatsAppIcon extends StatelessWidget {
  const _WhatsAppIcon();

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'WhatsApp',
    image: true,
    child: const SizedBox.square(
      dimension: 20,
      child: CustomPaint(painter: _WhatsAppIconPainter()),
    ),
  );
}

class _WhatsAppIconPainter extends CustomPainter {
  const _WhatsAppIconPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final center = Offset(size.width / 2, size.height / 2 - 0.5);
    final radius = size.shortestSide * 0.39;
    canvas.drawCircle(center, radius, paint);

    final tail = Path()
      ..moveTo(size.width * 0.29, size.height * 0.72)
      ..lineTo(size.width * 0.22, size.height * 0.88)
      ..lineTo(size.width * 0.40, size.height * 0.81);
    canvas.drawPath(tail, paint);

    final phone = Path()
      ..moveTo(size.width * 0.36, size.height * 0.35)
      ..cubicTo(
        size.width * 0.39,
        size.height * 0.59,
        size.width * 0.58,
        size.height * 0.68,
        size.width * 0.69,
        size.height * 0.66,
      )
      ..cubicTo(
        size.width * 0.74,
        size.height * 0.65,
        size.width * 0.76,
        size.height * 0.59,
        size.width * 0.71,
        size.height * 0.56,
      )
      ..lineTo(size.width * 0.62, size.height * 0.52)
      ..cubicTo(
        size.width * 0.58,
        size.height * 0.50,
        size.width * 0.55,
        size.height * 0.55,
        size.width * 0.52,
        size.height * 0.53,
      )
      ..cubicTo(
        size.width * 0.46,
        size.height * 0.50,
        size.width * 0.43,
        size.height * 0.46,
        size.width * 0.42,
        size.height * 0.42,
      )
      ..cubicTo(
        size.width * 0.41,
        size.height * 0.38,
        size.width * 0.46,
        size.height * 0.36,
        size.width * 0.43,
        size.height * 0.32,
      )
      ..lineTo(size.width * 0.39, size.height * 0.27)
      ..cubicTo(
        size.width * 0.36,
        size.height * 0.23,
        size.width * 0.31,
        size.height * 0.28,
        size.width * 0.36,
        size.height * 0.35,
      );
    canvas.drawPath(phone, paint);
  }

  @override
  bool shouldRepaint(_WhatsAppIconPainter oldDelegate) => false;
}
