import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_thread_tile.dart';
import 'package:avtoline_mobile/src/features/inquiries/realtime/inquiry_realtime_client.dart';

class InquiriesScreen extends ConsumerStatefulWidget {
  const InquiriesScreen({super.key});
  @override
  ConsumerState<InquiriesScreen> createState() => _InquiriesScreenState();
}

class _InquiriesScreenState extends ConsumerState<InquiriesScreen> {
  late final InquiriesController _controller;
  late final InquiryRealtimeClient _realtime;

  @override
  void initState() {
    super.initState();
    _controller = InquiriesController(ref.read(inquiriesRepositoryProvider))
      ..addListener(_refresh);
    _realtime = InquiryRealtimeClient(
      ref.read(inquiriesRepositoryProvider),
      ref.read(appEnvironmentProvider).apiBaseUri,
      onInquiryChanged: _controller.load,
    );
    Future<void>.microtask(_controller.load);
    Future<void>.microtask(_realtime.start);
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    _realtime.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(context.l10n.inquiriesTitle)),
    body: _body(),
  );

  Widget _body() {
    if (_controller.loading && _controller.page == null) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_controller.failure != null && _controller.page == null) {
      return Center(
        child: FilledButton(
          onPressed: _controller.load,
          child: Text(context.l10n.catalogRetry),
        ),
      );
    }
    final page = _controller.page;
    if (page == null || page.items.isEmpty) {
      return Center(child: Text(context.l10n.inquiriesEmpty));
    }
    return RefreshIndicator(
      onRefresh: _controller.load,
      child: ListView.separated(
        itemCount: page.items.length + (page.hasNextPage ? 1 : 0),
        separatorBuilder: (_, _) => const Divider(height: 1),
        itemBuilder: (context, index) {
          if (index == page.items.length) {
            return TextButton(
              onPressed: _controller.loadingMore ? null : _controller.loadMore,
              child: Text(context.l10n.catalogLoadMore),
            );
          }
          final thread = page.items[index];
          return InquiryThreadTile(
            thread: thread,
            onTap: () => InquiryDetailRoute(inquiryId: thread.id).push(context),
          );
        },
      ),
    );
  }
}
