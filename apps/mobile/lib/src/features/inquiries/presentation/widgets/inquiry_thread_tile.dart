import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_stage_label.dart';

/// Mirrors dashboard's "Recent Inquiries" preview row (_InquiryRow /
/// _CarThumbWithContactBadge in dashboard_screen.dart) exactly, so the full
/// list and the dashboard preview read as the same feature, not two
/// differently-styled UIs for the same data.
class InquiryThreadTile extends StatelessWidget {
  const InquiryThreadTile({
    required this.thread,
    required this.onTap,
    super.key,
  });
  final InquiryThread thread;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final displayName = thread.contactName.trim().isEmpty
        ? thread.listingTitle
        : thread.contactName;
    return ListTile(
      onTap: onTap,
      contentPadding: EdgeInsets.zero,
      leading: _CarThumbWithContactBadge(thread: thread),
      title: Text(
        displayName,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontWeight: thread.read ? FontWeight.w500 : FontWeight.w800,
        ),
      ),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (thread.listingTitle.isNotEmpty)
            Text(
              thread.listingTitle,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          Row(
            children: [
              Expanded(
                child: Text(thread.preview, maxLines: 1, overflow: TextOverflow.ellipsis),
              ),
              if (thread.dealerStage case final stage?)
                Padding(
                  padding: const EdgeInsets.only(left: AppSpacing.xs),
                  child: InquiryStageChip(key: Key('inquiryStage-${thread.id}'), stage: stage),
                ),
            ],
          ),
        ],
      ),
      isThreeLine: true,
      trailing: _Trailing(thread: thread),
    );
  }
}

class _Trailing extends StatelessWidget {
  const _Trailing({required this.thread});

  final InquiryThread thread;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        if (thread.lastMessageAt != null)
          Text(
            DateFormat.MMMd(
              context.l10n.localeName,
            ).format(thread.lastMessageAt!),
            style: Theme.of(
              context,
            ).textTheme.labelSmall?.copyWith(color: colors.onSurfaceVariant),
          ),
        if (!thread.read) ...[
          const SizedBox(height: AppSpacing.xxs),
          Icon(Icons.circle, size: 10, color: colors.primary),
        ],
      ],
    );
  }
}

/// The car photo is what a user actually recognizes at a glance — it leads
/// the row at a real, legible size. The contact identity is a small badge
/// overlapping its corner instead of a full-size leading avatar, the way
/// item-inquiry rows work in Vinted/Carousell-style apps.
class _CarThumbWithContactBadge extends StatelessWidget {
  const _CarThumbWithContactBadge({required this.thread});

  final InquiryThread thread;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 56,
    height: 56,
    child: Stack(
      clipBehavior: Clip.none,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(AppRadii.sm),
          child: AppNetworkImage(url: thread.listingImageUrl, memoryWidth: 160),
        ),
        Positioned(
          bottom: -4,
          right: -4,
          child: Container(
            padding: const EdgeInsets.all(1.5),
            decoration: BoxDecoration(
              color: Theme.of(context).scaffoldBackgroundColor,
              shape: BoxShape.circle,
            ),
            child: CircleAvatar(
              radius: 11,
              child: switch (_contactInitial()) {
                final letter? => Text(
                  letter,
                  style: Theme.of(context).textTheme.labelSmall,
                ),
                null => const Icon(Icons.person, size: 12),
              },
            ),
          ),
        ),
      ],
    ),
  );

  /// The first *letter* of the contact's name — falls back to a person icon
  /// (via a null return) when there isn't one, e.g. a name that's actually
  /// just a phone number ("+994...") would otherwise show a confusing "+".
  String? _contactInitial() {
    final match = RegExp(
      r'\p{L}',
      unicode: true,
    ).firstMatch(thread.contactName);
    return match?.group(0)?.toUpperCase();
  }
}
