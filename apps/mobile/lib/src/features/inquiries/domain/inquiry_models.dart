enum InquiryRole { buyer, seller }

/// The salon's own stage for an inquiry — dealer only, never shown to the
/// buyer (backend `InquiryDealerStatus`, web `inquiry.dealerStatus.*`).
enum InquiryDealerStage {
  newLead('NEW'),
  contacted('CONTACTED'),
  negotiating('NEGOTIATING'),
  sold('SOLD'),
  closed('CLOSED');

  const InquiryDealerStage(this.code);

  final String code;

  static InquiryDealerStage? fromCode(String? code) {
    for (final stage in values) {
      if (stage.code == code) return stage;
    }
    return null;
  }
}

/// A salon's quick reply, inserted into the message box (never sent alone).
final class ReplyTemplate {
  const ReplyTemplate({required this.id, required this.title, required this.body});

  final int id;
  final String title;
  final String body;
}

final class InquiryMessage {
  const InquiryMessage({
    required this.id,
    required this.role,
    required this.body,
    required this.createdAt,
    this.sentByName,
  });

  final int id;
  final InquiryRole role;
  final String body;
  final DateTime? createdAt;

  /// Salon side only: the team member who wrote a salon message.
  final String? sentByName;
}

final class InquiryThread {
  const InquiryThread({
    required this.id,
    required this.role,
    required this.messages,
    required this.read,
    required this.canSend,
    required this.awaitingYourReply,
    this.preview = '',
    this.contactName = '',
    this.contactPhone,
    this.listingId,
    this.listingTitle = '',
    this.listingImageUrl,
    this.lastMessageAt,
    this.dealerStage,
    this.dealerNote,
  });

  final int id;
  final InquiryRole role;
  final List<InquiryMessage> messages;
  final bool read;
  final bool canSend;
  final bool awaitingYourReply;
  final String preview;
  final String contactName;
  // Already unmasked, un-rate-limited on an established thread — same as
  // web's InquiryChatPanel, which shows it directly from the inquiry
  // response with no separate reveal call. That gating is deliberately
  // only for the pre-contact catalog listing page, not an ongoing chat.
  final String? contactPhone;
  final int? listingId;
  final String listingTitle;
  final String? listingImageUrl;
  final DateTime? lastMessageAt;

  /// Salon's seller side only; `null` for buyers and private sellers.
  final InquiryDealerStage? dealerStage;
  final String? dealerNote;

  InquiryThread copyWith({
    bool? read,
    List<InquiryMessage>? messages,
    InquiryDealerStage? dealerStage,
    String? dealerNote,
  }) =>
      InquiryThread(
        id: id,
        role: role,
        messages: messages ?? this.messages,
        read: read ?? this.read,
        canSend: canSend,
        awaitingYourReply: awaitingYourReply,
        preview: preview,
        contactName: contactName,
        contactPhone: contactPhone,
        listingId: listingId,
        listingTitle: listingTitle,
        listingImageUrl: listingImageUrl,
        lastMessageAt: lastMessageAt,
        dealerStage: dealerStage ?? this.dealerStage,
        dealerNote: dealerNote ?? this.dealerNote,
      );
}

final class InquiryPage {
  const InquiryPage({
    required this.items,
    required this.page,
    required this.hasNextPage,
    required this.totalItems,
  });

  final List<InquiryThread> items;
  final int page;
  final bool hasNextPage;
  final int totalItems;
}
