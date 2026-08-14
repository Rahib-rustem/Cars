import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

class CatalogMessage extends StatelessWidget {
  const CatalogMessage({
    required this.icon,
    required this.title,
    required this.actionLabel,
    required this.onAction,
    this.description,
    super.key,
  });

  final IconData icon;
  final String title;
  final String? description;
  final String actionLabel;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Column(
            children: [
              Icon(
                icon,
                size: 56,
                color: Theme.of(context).colorScheme.primary,
              ),
              const SizedBox(height: AppSpacing.md),
              Text(
                title,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              if (description != null) ...[
                const SizedBox(height: AppSpacing.xs),
                Text(description!, textAlign: TextAlign.center),
              ],
              const SizedBox(height: AppSpacing.lg),
              FilledButton(onPressed: onAction, child: Text(actionLabel)),
            ],
          ),
        ),
      ),
    );
  }
}

class CatalogPartialFailureBanner extends StatelessWidget {
  const CatalogPartialFailureBanner({required this.onRetry, super.key});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return MaterialBanner(
      content: Text(context.l10n.catalogPartialError),
      leading: const Icon(Icons.sync_problem),
      actions: [
        TextButton(onPressed: onRetry, child: Text(context.l10n.catalogRetry)),
      ],
    );
  }
}

class CatalogSkeleton extends StatelessWidget {
  const CatalogSkeleton({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final columns = width >= 1000
            ? 4
            : width >= 700
            ? 3
            : 2;
        return GridView.builder(
          padding: const EdgeInsets.all(AppSpacing.md),
          itemCount: columns * 3,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            mainAxisSpacing: AppSpacing.md,
            crossAxisSpacing: AppSpacing.md,
            mainAxisExtent: width >= 700 ? 270 : 238,
          ),
          itemBuilder: (context, index) =>
              const _ShimmerBox(borderRadius: AppRadii.lg),
        );
      },
    ),
  );
}

/// Mirrors [CatalogDetailScreen]'s real layout (gallery, title/price,
/// contact actions, specs grid, description) so the loading state doesn't
/// flash the unrelated catalog grid skeleton while a single listing loads.
class CatalogDetailSkeleton extends StatelessWidget {
  const CatalogDetailSkeleton({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SingleChildScrollView(
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const AspectRatio(aspectRatio: 16 / 10, child: _ShimmerBox()),
          const SizedBox(height: AppSpacing.lg),
          const _ShimmerBox(height: 24, width: 220),
          const SizedBox(height: AppSpacing.xs),
          const _ShimmerBox(height: 20, width: 140),
          const SizedBox(height: AppSpacing.lg),
          Row(
            children: const [
              Expanded(child: _ShimmerBox(height: 44)),
              SizedBox(width: AppSpacing.sm),
              Expanded(child: _ShimmerBox(height: 44)),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          const _ShimmerBox(height: 44),
          const SizedBox(height: AppSpacing.lg),
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: List.generate(
              6,
              (_) => const SizedBox(width: 150, child: _ShimmerBox(height: 56)),
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          const _ShimmerBox(height: 16),
          const SizedBox(height: AppSpacing.xs),
          const _ShimmerBox(height: 16),
          const SizedBox(height: AppSpacing.xs),
          const _ShimmerBox(height: 16, width: 200),
        ],
      ),
    ),
  );
}

class _ShimmerBox extends StatefulWidget {
  const _ShimmerBox({this.width, this.height, this.borderRadius});

  final double? width;
  final double? height;
  final double? borderRadius;

  @override
  State<_ShimmerBox> createState() => _ShimmerBoxState();
}

class _ShimmerBoxState extends State<_ShimmerBox>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  )..repeat(reverse: true);
  late final Animation<double> _opacity = CurvedAnimation(
    parent: _controller,
    curve: Curves.easeInOut,
  ).drive(Tween(begin: 0.4, end: 1));

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: _opacity,
    builder: (context, child) => Opacity(opacity: _opacity.value, child: child),
    child: Container(
      width: widget.width,
      height: widget.height,
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(widget.borderRadius ?? AppRadii.md),
      ),
    ),
  );
}
