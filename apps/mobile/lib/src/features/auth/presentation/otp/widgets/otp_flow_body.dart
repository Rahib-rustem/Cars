import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/otp_controller.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_code_form.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_phone_form.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/widgets/legal_links.dart';

/// The phone-then-code OTP flow, shared between [OtpScreen] (a full pushed
/// route) and an in-place overlay (e.g. a bottom sheet) so a multi-step form
/// can ask for login mid-flow without losing its in-memory state.
class OtpFlowBody extends ConsumerStatefulWidget {
  const OtpFlowBody({required this.onAuthenticated, this.headline, super.key});

  final ValueChanged<AuthUser> onAuthenticated;
  final Widget? headline;

  @override
  ConsumerState<OtpFlowBody> createState() => _OtpFlowBodyState();
}

class _OtpFlowBodyState extends ConsumerState<OtpFlowBody> {
  late final OtpController _controller;

  @override
  void initState() {
    super.initState();
    _controller = OtpController(
      ref.read(authRepositoryProvider),
      showDevCode:
          ref.read(appEnvironmentProvider).flavor == AppFlavor.development,
    )..addListener(_refresh);
  }

  void _refresh() {
    if (!mounted) return;
    if (_controller.step == OtpStep.authenticated) {
      widget.onAuthenticated(_controller.user!);
      return;
    }
    setState(() {});
  }

  String _error(AppFailure failure) => switch (failure.code) {
    'validation.phone' => context.l10n.authPhoneInvalid,
    'auth.otp_invalid' => context.l10n.authOtpInvalid,
    'auth.otp_expired' => context.l10n.authOtpExpired,
    'auth.otp_limit_exceeded' => context.l10n.authOtpLimit,
    'auth.otp_rate_limit' ||
    'auth.login_rate_limit' => context.l10n.authOtpRateLimit,
    // the real reason, same text as the web (AUTH-MOB-030)
    'auth.account_disabled' => context.l10n.authAccountDisabled,
    'service.sms_unavailable' => context.l10n.authSmsUnavailable,
    _ when failure is NetworkFailure => context.l10n.catalogOfflineTitle,
    _ => context.l10n.authUnexpectedError,
  };

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      if (widget.headline case final headline?) ...[
        headline,
        const SizedBox(height: AppSpacing.sm),
      ],
      Text(
        _controller.step == OtpStep.phone
            ? context.l10n.authPhoneHeadline
            : context.l10n.authCodeHeadline,
        style: Theme.of(context).textTheme.headlineSmall,
      ),
      const SizedBox(height: AppSpacing.sm),
      Text(context.l10n.authDescription),
      if (_controller.failure case final failure?) ...[
        const SizedBox(height: AppSpacing.md),
        MaterialBanner(
          content: Text(_error(failure)),
          actions: [
            TextButton(
              onPressed: _controller.clearFailure,
              child: Text(context.l10n.authDismiss),
            ),
          ],
        ),
      ],
      const SizedBox(height: AppSpacing.lg),
      if (_controller.step == OtpStep.phone)
        OtpPhoneForm(loading: _controller.loading, onSubmit: _controller.send)
      else
        OtpCodeForm(
          phone: _controller.phone,
          loading: _controller.loading,
          onSubmit: _controller.verify,
          onEditPhone: _controller.editPhone,
          onResend: _controller.resend,
          devCode: _controller.devCode,
        ),
      const SizedBox(height: AppSpacing.md),
      Text(
        context.l10n.authLegalConsent,
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodySmall,
      ),
      const LegalLinks(compact: true),
    ],
  );
}
