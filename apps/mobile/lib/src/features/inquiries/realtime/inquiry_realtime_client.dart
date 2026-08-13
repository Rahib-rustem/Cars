import 'dart:async';
import 'dart:convert';

import 'package:web_socket_channel/web_socket_channel.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';

typedef WebSocketConnector = WebSocketChannel Function(Uri uri);

final class InquiryRealtimeClient {
  InquiryRealtimeClient(
    this._repository,
    this._apiOrigin, {
    WebSocketConnector? connector,
    this.onInquiryChanged,
  }) : _connector = connector ?? WebSocketChannel.connect;

  final InquiriesRepository _repository;
  final Uri _apiOrigin;
  final WebSocketConnector _connector;
  final VoidCallback? onInquiryChanged;

  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _subscription;
  Timer? _retryTimer;
  Timer? _heartbeat;
  bool _active = false;
  int _retryAttempt = 0;

  Future<void> start() async {
    if (_active) return;
    _active = true;
    await _connect();
  }

  Future<void> _connect() async {
    if (!_active || _channel != null) return;
    final ticketResult = await _repository.createRealtimeTicket();
    if (!_active) return;
    if (ticketResult case Success(value: final ticket)) {
      final scheme = _apiOrigin.scheme == 'https' ? 'wss' : 'ws';
      final uri = _apiOrigin.replace(
        scheme: scheme,
        path: '/ws/notifications',
        queryParameters: {'ticket': ticket},
      );
      try {
        final channel = _connector(uri);
        _channel = channel;
        await channel.ready;
        if (!_active) {
          await channel.sink.close();
          return;
        }
        _retryAttempt = 0;
        _heartbeat = Timer.periodic(
          const Duration(seconds: 25),
          (_) => _channel?.sink.add('ping'),
        );
        _subscription = channel.stream.listen(
          _handleMessage,
          onDone: _reconnect,
          onError: (_) => _reconnect(),
          cancelOnError: true,
        );
        return;
      } on Object {
        await _closeChannel();
      }
    }
    _scheduleRetry();
  }

  void _handleMessage(dynamic payload) {
    if (payload is! String || payload == 'pong') return;
    try {
      final decoded = jsonDecode(payload);
      if (decoded is! Map<String, dynamic>) return;
      final metadata = decoded['metadata'];
      final category = decoded['category'];
      if ((metadata is Map && metadata['inquiryId'] != null) ||
          category == 'INQUIRY_RECEIVED' ||
          category == 'INQUIRY_REPLIED') {
        onInquiryChanged?.call();
      }
    } on FormatException {
      // Ignore non-JSON server frames; the heartbeat already handles plain pong.
    }
  }

  Future<void> _reconnect() async {
    await _closeChannel();
    _scheduleRetry();
  }

  void _scheduleRetry() {
    if (!_active || _retryTimer != null) return;
    final seconds = [1, 2, 4, 8, 16, 30][_retryAttempt.clamp(0, 5)];
    _retryAttempt++;
    _retryTimer = Timer(Duration(seconds: seconds), () {
      _retryTimer = null;
      _connect();
    });
  }

  Future<void> stop() async {
    _active = false;
    _retryTimer?.cancel();
    _retryTimer = null;
    await _closeChannel();
  }

  Future<void> _closeChannel() async {
    _heartbeat?.cancel();
    _heartbeat = null;
    await _subscription?.cancel();
    _subscription = null;
    final channel = _channel;
    _channel = null;
    await channel?.sink.close();
  }
}

typedef VoidCallback = void Function();
