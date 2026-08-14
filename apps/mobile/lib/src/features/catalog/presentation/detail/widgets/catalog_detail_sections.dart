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
      (context.l10n.detailLocation, detail.location),
    ].where((item) => item.$2?.isNotEmpty ?? false).toList();

    if (items.isEmpty) return const SizedBox.shrink();
    return CatalogDetailSection(
      title: context.l10n.detailSpecifications,
      child: LayoutBuilder(
        builder: (context, constraints) {
          // Two columns even on narrow phones: these are short label/value
          // pairs, so a single-column stack just wastes vertical space.
          final columns = constraints.maxWidth >= 600 ? 3 : 2;
          final width =
              (constraints.maxWidth - AppSpacing.sm * (columns - 1)) / columns;
          return Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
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
        Text(title, style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: AppSpacing.sm),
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
        borderRadius: BorderRadius.circular(AppRadii.md),
      ),
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: AppSpacing.xxs),
            Text(
              value,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodyLarge,
            ),
          ],
        ),
      ),
    );
  }
}
