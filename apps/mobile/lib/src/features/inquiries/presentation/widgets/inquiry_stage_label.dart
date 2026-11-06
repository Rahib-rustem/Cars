import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

String inquiryStageLabel(BuildContext context, InquiryDealerStage stage) => switch (stage) {
  InquiryDealerStage.newLead => context.l10n.inquiryStageNew,
  InquiryDealerStage.contacted => context.l10n.inquiryStageContacted,
  InquiryDealerStage.negotiating => context.l10n.inquiryStageNegotiating,
  InquiryDealerStage.sold => context.l10n.inquiryStageSold,
  InquiryDealerStage.closed => context.l10n.inquiryStageClosed,
};

/// The salon's stage as a small pill — same colours as web's list badge.
class InquiryStageChip extends StatelessWidget {
  const InquiryStageChip({required this.stage, super.key});

  final InquiryDealerStage stage;

  @override
  Widget build(BuildContext context) {
    final color = switch (stage) {
      InquiryDealerStage.newLead => AppColors.brand,
      InquiryDealerStage.sold => AppColors.success,
      InquiryDealerStage.closed => AppColors.mutedInk,
      _ => AppColors.warning,
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadii.pill),
      ),
      child: Text(
        inquiryStageLabel(context, stage),
        style: Theme.of(context).textTheme.labelSmall?.copyWith(color: color),
      ),
    );
  }
}
