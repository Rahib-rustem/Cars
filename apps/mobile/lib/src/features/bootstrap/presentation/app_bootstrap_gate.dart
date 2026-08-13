import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/bootstrap/application/app_bootstrap_controller.dart';
import 'package:avtoline_mobile/src/features/bootstrap/application/app_config_providers.dart';

class AppBootstrapGate extends ConsumerStatefulWidget {
  const AppBootstrapGate({required this.child, super.key});
  final Widget child;

  @override
  ConsumerState<AppBootstrapGate> createState() => _AppBootstrapGateState();
}

class _AppBootstrapGateState extends ConsumerState<AppBootstrapGate> {
  @override
  void initState() {
    super.initState();
    Future<void>.microtask(ref.read(appBootstrapControllerProvider).load);
  }

  @override
  Widget build(BuildContext context) {
    final controller = ref.watch(appBootstrapControllerProvider);
    return switch (controller.status) {
      AppBootstrapStatus.checking => const _CheckingScreen(),
      AppBootstrapStatus.maintenance => _BlockingScreen(
        icon: Icons.construction_outlined,
        title: context.l10n.maintenanceTitle,
        message:
            controller.config?.maintenanceMessage ??
            context.l10n.maintenanceDescription,
        action: context.l10n.catalogRetry,
        onAction: controller.load,
      ),
      AppBootstrapStatus.updateRequired => _BlockingScreen(
        icon: Icons.system_update_outlined,
        title: context.l10n.updateRequiredTitle,
        message: context.l10n.updateRequiredDescription(
          controller.config?.minimumSupportedVersion ?? '',
        ),
        action: context.l10n.updateRequiredAction,
        onAction: () async {
          final uri = controller.config?.storeUri;
          if (uri != null) await ref.read(appStoreLauncherProvider).open(uri);
        },
      ),
      AppBootstrapStatus.ready || AppBootstrapStatus.degraded => widget.child,
    };
  }
}

class _CheckingScreen extends StatelessWidget {
  const _CheckingScreen();
  @override
  Widget build(BuildContext context) => const ColoredBox(
    color: Color(0xFF171717),
    child: Center(child: CircularProgressIndicator()),
  );
}

class _BlockingScreen extends StatelessWidget {
  const _BlockingScreen({
    required this.icon,
    required this.title,
    required this.message,
    required this.action,
    required this.onAction,
  });

  final IconData icon;
  final String title;
  final String message;
  final String action;
  final Future<void> Function() onAction;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: AppSizes.contentMaxWidth),
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.xl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 56),
                const SizedBox(height: AppSpacing.lg),
                Text(title, style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: AppSpacing.sm),
                Text(message, textAlign: TextAlign.center),
                const SizedBox(height: AppSpacing.lg),
                FilledButton(onPressed: onAction, child: Text(action)),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
