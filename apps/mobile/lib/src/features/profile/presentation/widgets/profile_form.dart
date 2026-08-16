import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_validator.dart';

class ProfileForm extends StatefulWidget {
  const ProfileForm({
    required this.profile,
    required this.saving,
    required this.onSave,
    super.key,
  });

  final AccountProfile profile;
  final bool saving;
  final ValueChanged<AccountProfileDraft> onSave;

  @override
  State<ProfileForm> createState() => _ProfileFormState();
}

class _ProfileFormState extends State<ProfileForm> {
  final _formKey = GlobalKey<FormState>();
  final _validator = const ProfileValidator();
  late final TextEditingController _firstName;
  late final TextEditingController _lastName;
  late final TextEditingController _email;

  @override
  void initState() {
    super.initState();
    _firstName = TextEditingController(text: widget.profile.firstName);
    _lastName = TextEditingController(text: widget.profile.lastName);
    _email = TextEditingController(text: widget.profile.email);
  }

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Form(
    key: _formKey,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextFormField(
          controller: _firstName,
          textInputAction: TextInputAction.next,
          decoration: InputDecoration(labelText: context.l10n.profileFirstName),
          validator: (value) => _nameError(context, value ?? ''),
        ),
        const SizedBox(height: AppSpacing.md),
        TextFormField(
          controller: _lastName,
          textInputAction: TextInputAction.next,
          decoration: InputDecoration(labelText: context.l10n.profileLastName),
          validator: (value) => _nameError(context, value ?? ''),
        ),
        const SizedBox(height: AppSpacing.md),
        TextFormField(
          controller: _email,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.done,
          autocorrect: false,
          decoration: InputDecoration(labelText: context.l10n.profileEmail),
          validator: (value) => _emailError(context, value ?? ''),
          onFieldSubmitted: (_) => _submit(),
        ),
        const SizedBox(height: AppSpacing.md),
        TextFormField(
          initialValue: widget.profile.phone,
          enabled: false,
          decoration: InputDecoration(
            labelText: context.l10n.profilePhone,
            helperText: context.l10n.profilePhoneLocked,
            helperMaxLines: 2,
            suffixIcon: const Icon(Icons.lock_outline, size: 18),
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        FilledButton(
          onPressed: widget.saving ? null : _submit,
          child: widget.saving
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(context.l10n.profileSave),
        ),
      ],
    ),
  );

  String? _nameError(BuildContext context, String value) =>
      _validator.name(value) == null ? null : context.l10n.profileNameTooLong;

  String? _emailError(BuildContext context, String value) =>
      _validator.email(value) == null ? null : context.l10n.profileEmailInvalid;

  void _submit() {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    widget.onSave(
      AccountProfileDraft(
        firstName: _firstName.text,
        lastName: _lastName.text,
        email: _email.text,
      ),
    );
  }
}
