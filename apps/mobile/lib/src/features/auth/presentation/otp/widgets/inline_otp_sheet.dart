import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_flow_body.dart';

/// Presents the OTP flow as a bottom sheet on top of the current screen,
/// instead of navigating away, so in-progress state (e.g. a half-filled
/// listing or business-application form) survives the login interruption.
/// Resolves to `true` once authenticated, or `false` if the sheet is
/// dismissed without logging in.
class InlineOtpSheet extends ConsumerWidget {
  const InlineOtpSheet({super.key, this.prompt});

  /// Overrides the default "sign in to publish your listing" headline.
  final String? prompt;

  static Future<bool> show(BuildContext context, {String? prompt}) async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => InlineOtpSheet(prompt: prompt),
    );
    return result ?? false;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) => Padding(
    padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
    child: SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: OtpFlowBody(
          headline: Text(
            prompt ?? context.l10n.listingSubmitLoginPrompt,
            style: Theme.of(context).textTheme.titleMedium,
          ),
          onAuthenticated: (user) {
            ref.read(sessionControllerProvider).authenticated(user);
            Navigator.of(context).pop(true);
          },
        ),
      ),
    ),
  );
}
