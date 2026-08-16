final class AppNotification {
  const AppNotification({
    required this.id,
    required this.title,
    required this.read,
    this.type,
    this.category,
    this.message,
    this.link,
    this.metadata = const {},
    this.createdAt,
  });

  final String id;
  final String? type;
  final String? category;
  final String title;
  final String? message;
  final String? link;
  final Map<String, dynamic> metadata;
  final bool read;
  final DateTime? createdAt;
}
