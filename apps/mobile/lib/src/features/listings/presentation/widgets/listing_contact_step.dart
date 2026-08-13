import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';

class ListingContactStep extends StatefulWidget {
  const ListingContactStep({
    required this.controller,
    required this.onBack,
    required this.onContinue,
    super.key,
  });

  final ListingFormController controller;
  final VoidCallback onBack;
  final VoidCallback onContinue;

  @override
  State<ListingContactStep> createState() => _ListingContactStepState();
}

class _ListingContactStepState extends State<ListingContactStep> {
  late final TextEditingController _name;
  late final TextEditingController _phone;
  late final TextEditingController _email;
  late final TextEditingController _location;
  late final TextEditingController _description;

  @override
  void initState() {
    super.initState();
    final value = widget.controller.draft.contact;
    _name = TextEditingController(text: value.contactName);
    _phone = TextEditingController(text: value.contactPhone);
    _email = TextEditingController(text: value.contactEmail);
    _location = TextEditingController(text: value.location);
    _description = TextEditingController(text: value.description);
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    _location.dispose();
    _description.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final contact = widget.controller.draft.contact;
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        Text(
          context.l10n.listingContactTitle,
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: AppSpacing.lg),
        DropdownButtonFormField<ListingCatalogOption>(
          initialValue: _selectedColor(contact.colorId),
          isExpanded: true,
          decoration: InputDecoration(labelText: context.l10n.listingColor),
          items: widget.controller.colors
              .map(
                (value) => DropdownMenuItem(
                  value: value,
                  child: Text(value.name, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (value) => _update(
            widget.controller.draft.contact.copyWith(
              colorId: value?.id,
              colorName: value?.name,
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          controller: _name,
          label: context.l10n.listingContactName,
          maxLength: 120,
          onChanged: (value) => _current().copyWith(contactName: value),
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          controller: _phone,
          label: context.l10n.listingContactPhone,
          keyboardType: TextInputType.phone,
          onChanged: (value) => _current().copyWith(contactPhone: value),
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          controller: _email,
          label: context.l10n.listingContactEmail,
          maxLength: 255,
          keyboardType: TextInputType.emailAddress,
          onChanged: (value) => _current().copyWith(contactEmail: value),
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          controller: _location,
          label: context.l10n.listingLocation,
          onChanged: (value) => _current().copyWith(location: value),
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          controller: _description,
          label: context.l10n.listingDescription,
          maxLength: 4000,
          maxLines: 5,
          onChanged: (value) => _current().copyWith(description: value),
        ),
        const SizedBox(height: AppSpacing.lg),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: widget.onBack,
                child: Text(context.l10n.listingBack),
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: FilledButton(
                onPressed: widget.controller.canContinueContactStep
                    ? widget.onContinue
                    : null,
                child: Text(context.l10n.listingContinue),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _textField({
    required TextEditingController controller,
    required String label,
    required ListingContactDetails Function(String) onChanged,
    TextInputType? keyboardType,
    int? maxLength,
    int maxLines = 1,
  }) => TextField(
    controller: controller,
    keyboardType: keyboardType,
    maxLength: maxLength,
    maxLines: maxLines,
    decoration: InputDecoration(labelText: label),
    onChanged: (value) => _update(onChanged(value)),
  );

  ListingContactDetails _current() => widget.controller.draft.contact;

  void _update(ListingContactDetails value) {
    widget.controller.updateContact(value);
  }

  ListingCatalogOption? _selectedColor(String? id) {
    for (final color in widget.controller.colors) {
      if (color.id == id) return color;
    }
    return null;
  }
}
