import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/otp_controller.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_code_form.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_phone_form.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/widgets/legal_links.dart';

class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key});

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  late final OtpController _controller;

  @override
  void initState() {
    super.initState();
    _controller = OtpController(ref.read(authRepositoryProvider))
      ..addListener(_refresh);
  }

  void _refresh() {
    if (!mounted) return;
    if (_controller.step == OtpStep.authenticated) {
      ref.read(sessionControllerProvider).authenticated(_controller.user!);
      const CatalogRoute().go(context);
      return;
    }
    setState(() {});
  }

  String _error(AppFailure failure) => switch (failure.code) {
    'auth.otp_invalid' => context.l10n.authOtpInvalid,
    'auth.otp_expired' => context.l10n.authOtpExpired,
    'auth.otp_limit_exceeded' => context.l10n.authOtpLimit,
    'auth.otp_rate_limit' ||
    'auth.login_rate_limit' => context.l10n.authOtpRateLimit,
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
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.authTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 480),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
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
                    OtpPhoneForm(
                      loading: _controller.loading,
                      onSubmit: _controller.send,
                    )
                  else
                    OtpCodeForm(
                      phone: _controller.phone,
                      loading: _controller.loading,
                      onSubmit: _controller.verify,
                      onEditPhone: _controller.editPhone,
                      onResend: _controller.resend,
                    ),
                  const SizedBox(height: AppSpacing.md),
                  Text(
                    context.l10n.authLegalConsent,
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const LegalLinks(compact: true),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
