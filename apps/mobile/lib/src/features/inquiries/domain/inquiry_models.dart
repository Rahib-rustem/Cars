enum InquiryRole { buyer, seller }

final class InquiryMessage {
  const InquiryMessage({
    required this.id,
    required this.role,
    required this.body,
    required this.createdAt,
  });

  final int id;
  final InquiryRole role;
  final String body;
  final DateTime? createdAt;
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

  InquiryThread copyWith({bool? read, List<InquiryMessage>? messages}) =>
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
