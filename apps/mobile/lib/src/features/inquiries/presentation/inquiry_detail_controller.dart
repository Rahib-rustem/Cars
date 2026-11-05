import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

final class InquiryDetailController extends ChangeNotifier {
  InquiryDetailController(this._repository, this.id, {Random? random})
    : _random = random ?? Random.secure();
  final InquiriesRepository _repository;
  final int id;
  final Random _random;

  InquiryThread? thread;
  AppFailure? failure;
  bool loading = false;
  bool sending = false;
  String? _pendingBody;
  String? _pendingSubmissionKey;

  Future<void> load() async {
    if (loading) return;
    loading = true;
    failure = null;
    notifyListeners();
    final result = await _repository.getInquiry(id);
    loading = false;
    switch (result) {
      case Success(value: final value):
        thread = value;
        if (!value.read) await _markRead();
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  /// The salon saved its stage / note — reflect it without a reload.
  void applyDealerFields(InquiryDealerStage? stage, String? note) {
    final current = thread;
    if (current == null) return;
    thread = InquiryThread(
      id: current.id,
      role: current.role,
      messages: current.messages,
      read: current.read,
      canSend: current.canSend,
      awaitingYourReply: current.awaitingYourReply,
      preview: current.preview,
      contactName: current.contactName,
      contactPhone: current.contactPhone,
      listingId: current.listingId,
      listingTitle: current.listingTitle,
      listingImageUrl: current.listingImageUrl,
      lastMessageAt: current.lastMessageAt,
      dealerStage: stage ?? current.dealerStage,
      dealerNote: note,
    );
    notifyListeners();
  }

  Future<bool> send(String body) async {
    final text = body.trim();
    if (text.isEmpty || text.length > 2000 || sending) return false;
    sending = true;
    failure = null;
    notifyListeners();
    final submissionKey = _submissionKeyFor(text);
    final result = await _repository.sendMessage(id, text, submissionKey);
    sending = false;
    switch (result) {
      case Success(value: final value):
        thread = value;
        _pendingBody = null;
        _pendingSubmissionKey = null;
        notifyListeners();
        return true;
      case Failure(failure: final value):
        failure = value;
        notifyListeners();
        return false;
    }
  }

  /// Reuses the same idempotency key while the user retries the same
  /// message (e.g. after a timeout), so a retry can't create a duplicate
  /// message server-side. A new message gets a fresh key.
  String _submissionKeyFor(String text) {
    final pendingKey = _pendingSubmissionKey;
    if (_pendingBody == text && pendingKey != null) {
      return pendingKey;
    }
    final key = _newSubmissionKey();
    _pendingBody = text;
    _pendingSubmissionKey = key;
    return key;
  }

  String _newSubmissionKey() {
    final bytes = List<int>.generate(24, (_) => _random.nextInt(256));
    return base64UrlEncode(bytes).replaceAll('=', '');
  }

  Future<void> _markRead() async {
    thread = thread?.copyWith(read: true);
    final result = await _repository.markRead(id);
    if (result case Failure(failure: final value)) failure = value;
  }
}
