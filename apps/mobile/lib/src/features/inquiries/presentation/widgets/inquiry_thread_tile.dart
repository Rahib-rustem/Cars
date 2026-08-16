import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

class InquiryThreadTile extends StatelessWidget {
  const InquiryThreadTile({
    required this.thread,
    required this.onTap,
    super.key,
  });
  final InquiryThread thread;
  final VoidCallback onTap;

  /// The car's photo used to sit in the `leading` avatar slot — the exact
  /// spot a chat app puts the *other person's* photo, so the row read as
  /// "the car is messaging you" instead of "someone is asking about this
  /// car." A round contact-initials avatar now takes that slot; the car
  /// photo moved to a small thumbnail next to its title, alongside the
  /// message preview.
  @override
  Widget build(BuildContext context) {
    final displayName = thread.contactName.trim().isEmpty
        ? thread.listingTitle
        : thread.contactName;
    return ListTile(
      onTap: onTap,
      contentPadding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.xs,
      ),
      leading: CircleAvatar(child: Text(_initials(displayName))),
      title: Row(
        children: [
          Expanded(
            child: Text(
              displayName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontWeight: thread.read ? FontWeight.w600 : FontWeight.w800,
              ),
            ),
          ),
          if (!thread.read)
            Container(
              width: 9,
              height: 9,
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary,
                shape: BoxShape.circle,
              ),
            ),
        ],
      ),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: SizedBox.square(
                  dimension: 20,
                  child: AppNetworkImage(
                    url: thread.listingImageUrl,
                    memoryWidth: 60,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: Text(
                  thread.listingTitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
          Text(thread.preview, maxLines: 2, overflow: TextOverflow.ellipsis),
        ],
      ),
      isThreeLine: true,
      trailing: thread.lastMessageAt == null
          ? null
          : Text(DateFormat.MMMd().format(thread.lastMessageAt!)),
    );
  }

  String _initials(String name) {
    final trimmed = name.trim();
    return trimmed.isEmpty ? '?' : trimmed.substring(0, 1).toUpperCase();
  }
}
