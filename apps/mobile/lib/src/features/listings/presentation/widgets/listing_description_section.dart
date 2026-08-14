import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// Web's "Təsvir" card — its own section, not bundled with price or
/// contact fields. Web uses a rich-text editor; this uses a plain
/// multiline field since Flutter has no first-party rich-text editor
/// wired into this project yet, but the field, label and 4000-char limit
/// match.
class ListingDescriptionSection extends StatefulWidget {
  const ListingDescriptionSection({required this.controller, super.key});

  final ListingFormController controller;

  @override
  State<ListingDescriptionSection> createState() =>
      _ListingDescriptionSectionState();
}

class _ListingDescriptionSectionState extends State<ListingDescriptionSection> {
  late final TextEditingController _description;

  @override
  void initState() {
    super.initState();
    _description = TextEditingController(
      text: widget.controller.draft.contact.description,
    );
  }

  @override
  void dispose() {
    _description.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingDescriptionTitle),
        const SizedBox(height: AppSpacing.sm),
        TextField(
          key: const Key('listingDescriptionField'),
          controller: _description,
          maxLength: 4000,
          maxLines: 5,
          decoration: InputDecoration(
            labelText: context.l10n.listingDescription,
            // Without this, Material centers an unfocused multiline
            // field's label vertically across the whole 5-line height
            // instead of pinning it to the first line like a normal
            // textarea placeholder — this is the standard Flutter fix.
            alignLabelWithHint: true,
          ),
          onChanged: (value) => widget.controller.updateContact(
            widget.controller.draft.contact.copyWith(description: value),
          ),
        ),
      ],
    );
  }
}
