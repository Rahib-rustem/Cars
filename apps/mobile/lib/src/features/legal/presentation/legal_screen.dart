import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/widgets/legal_links.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_providers.dart';

class LegalScreen extends ConsumerWidget {
  const LegalScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final telemetry = ref.watch(telemetryControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.legalTitle)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            Text(
              context.l10n.legalDataTitle,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(context.l10n.legalDataDescription),
            const SizedBox(height: AppSpacing.md),
            _DataItem(
              icon: Icons.phone_android_outlined,
              text: context.l10n.legalDataAccount,
            ),
            _DataItem(
              icon: Icons.favorite_border,
              text: context.l10n.legalDataActivity,
            ),
            _DataItem(
              icon: Icons.notifications_none,
              text: context.l10n.legalDataPush,
            ),
            _DataItem(
              icon: Icons.lock_outline,
              text: context.l10n.legalDataStorage,
            ),
            const SizedBox(height: AppSpacing.md),
            SwitchListTile.adaptive(
              contentPadding: EdgeInsets.zero,
              value: telemetry.enabled,
              onChanged: telemetry.initialized ? telemetry.setEnabled : null,
              title: Text(context.l10n.telemetryConsentTitle),
              subtitle: Text(context.l10n.telemetryConsentDescription),
            ),
            const SizedBox(height: AppSpacing.lg),
            Text(context.l10n.legalCanonicalNotice),
            const SizedBox(height: AppSpacing.sm),
            const LegalLinks(),
          ],
        ),
      ),
    );
  }
}

class _DataItem extends StatelessWidget {
  const _DataItem({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 22),
        const SizedBox(width: AppSpacing.sm),
        Expanded(child: Text(text)),
      ],
    ),
  );
}
