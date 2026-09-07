import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// Collapsible field group — an icon badge + title + a one-line "what's
/// already here" summary, the real inputs only shown when expanded. Purely
/// a display concern: every field inside stays live in whatever controller
/// backs it, whether its group is open or not. Shared by the salon profile
/// and business application forms so both read as the same short
/// "checklist of sections" (mirrors web's `AccordionSection`, 2026-09-05).
///
/// Web swaps the subtitle for a static hint while a section is open and
/// the summary while it's closed; mobile always shows the summary. A first
/// attempt at that swap (a `ListenableBuilder` around `ExpansionTile`,
/// listening to the same controller `ExpansionTile` itself drives) hit a
/// real `!_dirty` framework assertion — `Expansible.initState()` calls
/// `controller.expand()`/`.collapse()` synchronously, which notifies
/// listeners *while the tile's own element is still being mounted*, and
/// rebuilding an ancestor from inside that window isn't safe. Not worth
/// re-attempting for a static-text nicety.
class CollapsibleFormSection extends StatelessWidget {
  const CollapsibleFormSection({
    super.key,
    this.icon,
    required this.title,
    required this.summary,
    required this.children,
    required this.controller,
    this.initiallyExpanded = false,
  });

  final IconData? icon;
  final String title;

  /// A live "what's already filled in" readout, not a static description —
  /// shown under the title regardless of open/closed state.
  final String summary;

  final List<Widget> children;

  /// Owned by the caller's State — see the field of the same name on
  /// whichever screen uses this, for why a plain Dart controller replaced
  /// ExpansionTile's own PageStorage-based restoration.
  final ExpansibleController controller;
  final bool initiallyExpanded;

  @override
  Widget build(BuildContext context) => Card(
    margin: EdgeInsets.zero,
    clipBehavior: Clip.antiAlias,
    child: Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        controller: controller,
        initiallyExpanded: initiallyExpanded,
        leading: icon == null
            ? null
            : CircleAvatar(
                radius: 18,
                backgroundColor: Theme.of(
                  context,
                ).colorScheme.primary.withValues(alpha: 0.1),
                foregroundColor: Theme.of(context).colorScheme.primary,
                child: Icon(icon, size: 18),
              ),
        title: Text(title, style: Theme.of(context).textTheme.titleSmall),
        subtitle: Text(
          summary,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: Theme.of(context).textTheme.bodySmall,
        ),
        // Top padding isn't cosmetic here: a floating label needs to poke
        // up above the field's own box, and with 0 clearance above the
        // first child it butted right up against the header divider,
        // reading as cut off (istifadəçi: "company name label tam
        // görünmür", 2026-09-05).
        childrenPadding: const EdgeInsets.fromLTRB(
          AppSpacing.md,
          AppSpacing.sm,
          AppSpacing.md,
          AppSpacing.md,
        ),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: children,
      ),
    ),
  );
}
