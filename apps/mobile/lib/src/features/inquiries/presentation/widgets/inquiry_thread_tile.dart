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

  @override
  Widget build(BuildContext context) => ListTile(
    onTap: onTap,
    contentPadding: const EdgeInsets.symmetric(
      horizontal: AppSpacing.md,
      vertical: AppSpacing.xs,
    ),
    leading: ClipRRect(
      borderRadius: BorderRadius.circular(AppRadii.sm),
      child: SizedBox.square(
        dimension: 56,
        child: AppNetworkImage(url: thread.listingImageUrl, memoryWidth: 160),
      ),
    ),
    title: Row(
      children: [
        Expanded(
          child: Text(
            thread.listingTitle,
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
    subtitle: Text(
      thread.preview,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
    ),
    trailing: thread.lastMessageAt == null
        ? null
        : Text(DateFormat.MMMd().format(thread.lastMessageAt!)),
  );
}
