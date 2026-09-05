import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// Collapsible field group — a title + one-line summary when collapsed, the
/// real inputs when expanded. Purely a display concern: every field inside
/// stays live in whatever controller backs it, whether its group is open or
/// not. Shared by the salon profile and business application forms so both
/// read as the same short "checklist of sections" (mirrors web's
/// `SalonVerificationView` accordion, 2026-09-05).
class CollapsibleFormSection extends StatelessWidget {
  const CollapsibleFormSection({
    super.key,
    required this.title,
    required this.subtitle,
    required this.children,
    this.initiallyExpanded = false,
    this.controller,
  });

  final String title;
  final String subtitle;
  final List<Widget> children;
  final bool initiallyExpanded;

  /// Lets the caller keep the section open across a rebuild triggered from
  /// deep inside it (e.g. an image upload's setState) by owning the
  /// expanded/collapsed bool itself, in a field on its own State — plain
  /// Dart state, not `ExpansionTile`'s implicit `PageStorage` restoration.
  ///
  /// That implicit path was tried first and reverted: `PageStorage` derives
  /// each widget's storage key from the chain of `PageStorageKey`s above it,
  /// so an explicit key on this tile was *also* picked up — as the same
  /// identifier — by any unkeyed `Scrollable` nested in [children] (the
  /// cover-photo picker's own horizontal thumbnail list, in practice). That
  /// pair then read back each other's stored value — this tile's `bool`
  /// interpreted as the thumbnail list's scroll-offset `double` — and threw
  /// on the `as double?` cast the moment the section was expanded
  /// (2026-09-05, istifadəçi: "form ətraflı kliklədikdə error olur").
  final ExpansibleController? controller;

  @override
  Widget build(BuildContext context) => Card(
    margin: EdgeInsets.zero,
    clipBehavior: Clip.antiAlias,
    child: Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        controller: controller,
        initiallyExpanded: initiallyExpanded,
        title: Text(title, style: Theme.of(context).textTheme.titleSmall),
        subtitle: Text(
          subtitle,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: Theme.of(context).textTheme.bodySmall,
        ),
        childrenPadding: const EdgeInsets.fromLTRB(
          AppSpacing.md,
          0,
          AppSpacing.md,
          AppSpacing.md,
        ),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: children,
      ),
    ),
  );
}
