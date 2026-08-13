import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';

class OtpCodeForm extends StatefulWidget {
  const OtpCodeForm({
    required this.phone,
    required this.loading,
    required this.onSubmit,
    required this.onEditPhone,
    required this.onResend,
    super.key,
  });
  final String phone;
  final bool loading;
  final ValueChanged<String> onSubmit;
  final VoidCallback onEditPhone;
  final VoidCallback onResend;

  @override
  State<OtpCodeForm> createState() => _OtpCodeFormState();
}

class _OtpCodeFormState extends State<OtpCodeForm> {
  final _formKey = GlobalKey<FormState>();
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Form(
    key: _formKey,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(context.l10n.authCodeSent(widget.phone)),
        TextButton(
          onPressed: widget.loading ? null : widget.onEditPhone,
          child: Text(context.l10n.authChangePhone),
        ),
        TextButton(
          onPressed: widget.loading ? null : widget.onResend,
          child: Text(context.l10n.authResendCode),
        ),
        TextFormField(
          controller: _controller,
          enabled: !widget.loading,
          keyboardType: TextInputType.number,
          autofillHints: const [AutofillHints.oneTimeCode],
          inputFormatters: [
            FilteringTextInputFormatter.digitsOnly,
            LengthLimitingTextInputFormatter(6),
          ],
          decoration: InputDecoration(labelText: context.l10n.authCodeLabel),
          validator: (value) =>
              value?.length == 6 ? null : context.l10n.authCodeInvalid,
        ),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: widget.loading
              ? null
              : () {
                  if (_formKey.currentState!.validate()) {
                    widget.onSubmit(_controller.text);
                  }
                },
          child: Text(context.l10n.authVerify),
        ),
      ],
    ),
  );
}
