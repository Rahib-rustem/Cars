import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

final class InquiryDetailController extends ChangeNotifier {
  InquiryDetailController(this._repository, this.id);
  final InquiriesRepository _repository;
  final int id;

  InquiryThread? thread;
  AppFailure? failure;
  bool loading = false;
  bool sending = false;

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

  Future<bool> send(String body) async {
    final text = body.trim();
    if (text.isEmpty || text.length > 2000 || sending) return false;
    sending = true;
    failure = null;
    notifyListeners();
    final result = await _repository.sendMessage(id, text);
    sending = false;
    switch (result) {
      case Success(value: final value):
        thread = value;
        notifyListeners();
        return true;
      case Failure(failure: final value):
        failure = value;
        notifyListeners();
        return false;
    }
  }

  Future<void> _markRead() async {
    thread = thread?.copyWith(read: true);
    final result = await _repository.markRead(id);
    if (result case Failure(failure: final value)) failure = value;
  }
}
