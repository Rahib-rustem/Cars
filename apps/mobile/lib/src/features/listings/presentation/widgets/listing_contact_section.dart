import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/az_phone.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// "Əlaqə məlumatları" card — name, phone and an optional email. Color
/// lives in its own "Görünüş" card, and location/description moved to
/// the price/description cards.
///
/// A dealer's name and phone are the salon's ([salonContact]): shown, saved
/// to the draft and locked — the server stores the salon's on every dealer
/// listing anyway, same as web's `dealerLocked` contact fields.
class ListingContactSection extends StatefulWidget {
  const ListingContactSection({
    required this.controller,
    this.salonContact,
    super.key,
  });

  final ListingFormController controller;
  final ({String name, String phone})? salonContact;

  @override
  State<ListingContactSection> createState() => _ListingContactSectionState();
}

class _ListingContactSectionState extends State<ListingContactSection> {
  late final TextEditingController _name;
  late final TextEditingController _phone;
  late final TextEditingController _email;
  bool _phoneRejected = false;

  @override
  void initState() {
    super.initState();
    final value = widget.controller.draft.contact;
    _name = TextEditingController(text: value.contactName);
    _phone = TextEditingController(text: value.contactPhone);
    _email = TextEditingController(text: value.contactEmail);
    // a restored draft with a number that is not issued shows why at once
    _phoneRejected = normalizeAzPhone(value.contactPhone).isNotEmpty &&
        !isAzContactPhone(value.contactPhone);
    _applySalonContact();
  }

  @override
  void didUpdateWidget(ListingContactSection oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.salonContact != widget.salonContact) _applySalonContact();
  }

  void _applySalonContact() {
    final salon = widget.salonContact;
    if (salon == null) return;
    final phone = parseAzPhoneInput(salon.phone);
    _name.text = salon.name;
    _phone.text = phone;
    _phoneRejected = false;
    // after this frame: called from initState/didUpdateWidget, i.e. mid-build
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final current = _current();
      if (current.contactName != salon.name || current.contactPhone != phone) {
        _update(current.copyWith(contactName: salon.name, contactPhone: phone));
      }
    });
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locked = widget.salonContact != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingContactTitle),
        const SizedBox(height: AppSpacing.sm),
        _textField(
          key: const Key('listingContactNameField'),
          controller: _name,
          label: context.l10n.listingContactName,
          maxLength: 120,
          locked: locked,
          onChanged: (value) => _current().copyWith(contactName: value),
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          key: const Key('listingContactPhoneField'),
          controller: _phone,
          label: context.l10n.listingContactPhone,
          keyboardType: TextInputType.phone,
          locked: locked,
          // The visible field keeps whatever the user actually typed
          // (070 834 66 69, 0708346669, +994708346669 — anything), but
          // what's stored is always normalized to +994… first, same as
          // web's parseAzPhoneInput. Otherwise a natural local-format
          // phone number would never match strict validation and the
          // submit button at the bottom of the form would never appear,
          // with no error explaining why.
          // A complete number with a code that is not issued (011…, 000…) is
          // named under the field — otherwise the stricter check (R7,
          // 2026-11-26) would only hide the submit button, with no reason.
          errorText: _phoneRejected ? context.l10n.listingContactPhoneInvalid : null,
          onChanged: (value) {
            final rejected =
                normalizeAzPhone(value).isNotEmpty && !isAzContactPhone(value);
            if (rejected != _phoneRejected) setState(() => _phoneRejected = rejected);
            return _current().copyWith(contactPhone: parseAzPhoneInput(value));
          },
        ),
        const SizedBox(height: AppSpacing.md),
        _textField(
          key: const Key('listingContactEmailField'),
          controller: _email,
          label: context.l10n.listingContactEmail,
          maxLength: 255,
          keyboardType: TextInputType.emailAddress,
          onChanged: (value) => _current().copyWith(contactEmail: value),
        ),
      ],
    );
  }

  Widget _textField({
    required TextEditingController controller,
    required String label,
    required ListingContactDetails Function(String) onChanged,
    Key? key,
    TextInputType? keyboardType,
    int? maxLength,
    int maxLines = 1,
    String? errorText,
    bool locked = false,
  }) => TextField(
    key: key,
    controller: controller,
    keyboardType: keyboardType,
    // a locked field has nothing to count, and its counter cut the "locked" note short
    maxLength: locked ? null : maxLength,
    maxLines: maxLines,
    enabled: !locked,
    decoration: InputDecoration(
      labelText: label,
      errorText: errorText,
      helperText: locked ? context.l10n.listingContactDealerLocked : null,
    ),
    onChanged: (value) => _update(onChanged(value)),
  );

  ListingContactDetails _current() => widget.controller.draft.contact;

  void _update(ListingContactDetails value) {
    widget.controller.updateContact(value);
  }
}
