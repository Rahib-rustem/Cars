import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';

class OtpPhoneForm extends StatefulWidget {
  const OtpPhoneForm({
    required this.loading,
    required this.onSubmit,
    super.key,
  });

  final bool loading;
  final ValueChanged<String> onSubmit;

  @override
  State<OtpPhoneForm> createState() => _OtpPhoneFormState();
}

class _OtpPhoneFormState extends State<OtpPhoneForm> {
  final _formKey = GlobalKey<FormState>();
  final _controller = TextEditingController(text: '+994');

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextFormField(
            controller: _controller,
            enabled: !widget.loading,
            keyboardType: TextInputType.phone,
            autofillHints: const [AutofillHints.telephoneNumber],
            inputFormatters: [
              FilteringTextInputFormatter.allow(RegExp(r'[0-9+ ()-]')),
            ],
            decoration: InputDecoration(labelText: context.l10n.authPhoneLabel),
            validator: (value) =>
                RegExp(
                  r'^\+?[0-9]{7,15}$',
                ).hasMatch((value ?? '').replaceAll(RegExp(r'[\s()-]'), ''))
                ? null
                : context.l10n.authPhoneInvalid,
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
            child: Text(context.l10n.authSendCode),
          ),
        ],
      ),
    );
  }
}
