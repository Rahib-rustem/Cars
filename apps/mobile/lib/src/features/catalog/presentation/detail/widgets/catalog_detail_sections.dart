import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:flutter/material.dart';

class CatalogDetailSpecifications extends StatelessWidget {
  const CatalogDetailSpecifications({required this.detail, super.key});

  final CatalogDetail detail;

  @override
  Widget build(BuildContext context) {
    final items = <(String, String?)>[
      (context.l10n.detailYear, detail.year?.toString()),
      (
        context.l10n.detailMileage,
        detail.mileage == null
            ? null
            : '${detail.mileage} ${detail.mileageUnit ?? 'km'}',
      ),
      (context.l10n.detailFuel, detail.fuelType),
      (context.l10n.detailTransmission, detail.transmission),
      (context.l10n.detailBodyType, detail.bodyType),
      (
        context.l10n.detailEngine,
        detail.engineSize == null ? null : '${detail.engineSize} cc',
      ),
      (context.l10n.detailHorsepower, detail.horsepower?.toString()),
      (context.l10n.detailColor, detail.color),
      // By-order cars are not in a city yet — "Xaricdən gətirilir", as on web and the source.
      (
        context.l10n.detailLocation,
        detail.availableByOrder
            ? context.l10n.orderPriceCityAbroad
            : detail.location,
      ),
      (context.l10n.detailCondition, detail.condition),
      (context.l10n.detailDrivetrain, detail.drivetrain),
      (context.l10n.detailDoors, detail.doors?.toString()),
      (context.l10n.detailSeats, detail.seats?.toString()),
      (
        context.l10n.detailMarket,
        detail.marketName?.isNotEmpty ?? false
            ? detail.marketName
            : detail.marketId,
      ),
      (
        context.l10n.detailHasHit,
        detail.hasHit ? context.l10n.detailYes : context.l10n.detailNo,
      ),
      (
        context.l10n.detailPainted,
        detail.painted ? context.l10n.detailYes : context.l10n.detailNo,
      ),
      (
        context.l10n.detailForParts,
        detail.forParts ? context.l10n.detailYes : context.l10n.detailNo,
      ),
    ].where((item) => item.$2?.isNotEmpty ?? false).toList();

    if (items.isEmpty) return const SizedBox.shrink();
    return CatalogDetailSection(
      title: context.l10n.detailSpecifications,
      child: LayoutBuilder(
        builder: (context, constraints) {
          // 3 columns even on narrow phones: these are short label/value
          // pairs, so 2 columns just wasted horizontal space and pushed
          // everything below it further down the page.
          final columns = constraints.maxWidth >= 600 ? 4 : 3;
          final width =
              (constraints.maxWidth - AppSpacing.xxs * (columns - 1)) / columns;
          return Wrap(
            spacing: AppSpacing.xxs,
            runSpacing: AppSpacing.xxs,
            children: [
              for (final item in items)
                SizedBox(
                  width: width,
                  child: _SpecificationTile(label: item.$1, value: item.$2!),
                ),
            ],
          );
        },
      ),
    );
  }
}

class CatalogDetailExtras extends StatelessWidget {
  const CatalogDetailExtras({required this.extras, super.key});

  final List<String> extras;

  @override
  Widget build(BuildContext context) {
    if (extras.isEmpty) return const SizedBox.shrink();
    return CatalogDetailSection(
      title: context.l10n.detailExtras,
      child: Wrap(
        spacing: AppSpacing.xxs,
        runSpacing: AppSpacing.xxs,
        children: [
          for (final extra in extras)
            Chip(
              label: Text(extra),
              labelStyle: Theme.of(context).textTheme.labelMedium,
              backgroundColor: Theme.of(
                context,
              ).colorScheme.surfaceContainerLow.withValues(alpha: 0.65),
              side: BorderSide(
                color: Theme.of(
                  context,
                ).colorScheme.outlineVariant.withValues(alpha: 0.55),
              ),
              labelPadding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.xs,
              ),
              padding: EdgeInsets.zero,
              visualDensity: VisualDensity.compact,
              materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
        ],
      ),
    );
  }
}

/// Credit/barter/VIN-verified highlights near the price — shown only for
/// whichever apply, so an ordinary listing with none of these renders
/// nothing here rather than an empty row.
class CatalogDetailHighlights extends StatelessWidget {
  const CatalogDetailHighlights({required this.detail, super.key});

  final CatalogDetail detail;

  @override
  Widget build(BuildContext context) {
    final chips = [
      if (detail.creditAvailable)
        _HighlightChip(
          icon: Icons.payments_outlined,
          label: context.l10n.detailCreditAvailable,
        ),
      if (detail.barterPossible)
        _HighlightChip(
          icon: Icons.swap_horiz,
          label: context.l10n.detailBarterPossible,
        ),
      if (detail.vinVerified)
        _HighlightChip(
          icon: Icons.verified_outlined,
          label: context.l10n.detailVinVerified,
        ),
    ];
    if (chips.isEmpty) return const SizedBox.shrink();
    return Wrap(
      spacing: AppSpacing.xs,
      runSpacing: AppSpacing.xs,
      children: chips,
    );
  }
}

/// A compact pill rather than a Material [Chip] — Chip's default avatar +
/// padding pushed credit/barter onto separate lines on narrower phones even
/// though both labels are short; this reliably keeps 2-3 together on one row.
class _HighlightChip extends StatelessWidget {
  const _HighlightChip({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    return CustomPaint(
      foregroundPainter: _DottedPillBorderPainter(color: primary),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: primary.withValues(alpha: 0.025),
          borderRadius: BorderRadius.circular(AppRadii.pill),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xxs,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: primary),
              const SizedBox(width: AppSpacing.xxs),
              Text(
                label,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: primary,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DottedPillBorderPainter extends CustomPainter {
  const _DottedPillBorderPainter({required this.color});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(
          rect.deflate(0.75),
          const Radius.circular(AppRadii.pill),
        ),
      );
    final paint = Paint()
      ..color = color.withValues(alpha: 0.38)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..strokeCap = StrokeCap.round;

    for (final metric in path.computeMetrics()) {
      const dot = 1.2;
      const gap = 2.8;
      for (double offset = 0; offset < metric.length; offset += dot + gap) {
        canvas.drawPath(metric.extractPath(offset, offset + dot), paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DottedPillBorderPainter oldDelegate) =>
      oldDelegate.color != color;
}

class CatalogDetailSection extends StatelessWidget {
  const CatalogDetailSection({
    required this.title,
    required this.child,
    super.key,
  });

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: Theme.of(
            context,
          ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: AppSpacing.xs),
        child,
      ],
    );
  }
}

class _SpecificationTile extends StatelessWidget {
  const _SpecificationTile({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerLow,
        borderRadius: BorderRadius.circular(AppRadii.sm),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.xs,
          vertical: AppSpacing.xxs,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall,
            ),
            const SizedBox(height: 2),
            Text(
              value,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(
                context,
              ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }
}
