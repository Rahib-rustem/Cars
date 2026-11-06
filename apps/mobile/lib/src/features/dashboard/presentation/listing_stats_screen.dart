import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart' hide TextDirection;

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_providers.dart';

/// One listing's activity per day — web's `/dashboard/listings/[id]/stats`.
class ListingStatsScreen extends ConsumerStatefulWidget {
  const ListingStatsScreen({required this.listingId, super.key});

  final int listingId;

  @override
  ConsumerState<ListingStatsScreen> createState() => _ListingStatsScreenState();
}

class _ListingStatsScreenState extends ConsumerState<ListingStatsScreen> {
  int _days = 30;
  bool _loading = true;
  AppFailure? _failure;
  ListingDailyStats? _data;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final mine = ++_generation;
    setState(() {
      _loading = true;
      _failure = null;
    });
    final result = await ref
        .read(dashboardRepositoryProvider)
        .getListingStats(widget.listingId, days: _days);
    if (!mounted || mine != _generation) return;
    setState(() {
      _loading = false;
      switch (result) {
        case Success(value: final value):
          _data = value;
        case Failure(failure: final value):
          _failure = value;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final data = _data;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.listingStatsTitle)),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _load,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              if (data != null)
                Text(
                  data.carTitle,
                  key: const Key('listingStatsTitle'),
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              const SizedBox(height: AppSpacing.sm),
              SegmentedButton<int>(
                showSelectedIcon: false,
                segments: [
                  ButtonSegment(value: 7, label: Text(l10n.dashboardPeriod7d)),
                  ButtonSegment(value: 30, label: Text(l10n.dashboardPeriod30d)),
                  ButtonSegment(value: 90, label: Text(l10n.dashboardPeriod90d)),
                ],
                selected: {_days},
                onSelectionChanged: (selection) {
                  _days = selection.first;
                  _load();
                },
              ),
              const SizedBox(height: AppSpacing.md),
              if (_failure != null) ...[
                Text(
                  l10n.dashboardStatsLoadFailed(_failure!.code),
                  key: const Key('listingStatsError'),
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
                const SizedBox(height: AppSpacing.sm),
                OutlinedButton(onPressed: _load, child: Text(l10n.catalogRetry)),
              ],
              if (_loading && data == null)
                const Center(child: CircularProgressIndicator())
              else if (data != null) ...[
                _Totals(totals: data.totals),
                const SizedBox(height: AppSpacing.md),
                if (data.totals.isEmpty)
                  Text(l10n.listingStatsEmpty, key: const Key('listingStatsEmpty'))
                else
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(AppSpacing.sm),
                      child: _DailyChart(days: data.days),
                    ),
                  ),
                const SizedBox(height: AppSpacing.md),
                _DayTable(days: data.days),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _Totals extends StatelessWidget {
  const _Totals({required this.totals});

  final ListingStatsTotals totals;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final format = NumberFormat.decimalPattern(l10n.localeName);
    final items = [
      (l10n.dashboardStatViews, totals.views, 'views'),
      (l10n.dashboardStatPhoneReveals, totals.phoneReveals, 'phoneReveals'),
      (l10n.dashboardStatFavorites, totals.favorites, 'favorites'),
      (l10n.dashboardStatInquiries, totals.inquiries, 'inquiries'),
    ];
    Widget card((String, int, String) item) => Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.sm),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(item.$1, style: Theme.of(context).textTheme.bodySmall),
            Text(
              format.format(item.$2),
              key: Key('listingTotal-${item.$3}'),
              style: Theme.of(context).textTheme.titleLarge,
            ),
          ],
        ),
      ),
    );
    // Two cards a row, each as tall as its content: a fixed aspect-ratio grid overflowed once a
    // label ("Telefon açılışı") wrapped on a phone.
    return Column(
      children: [
        for (var i = 0; i < items.length; i += 2)
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(child: card(items[i])),
                const SizedBox(width: AppSpacing.sm),
                Expanded(child: i + 1 < items.length ? card(items[i + 1]) : const SizedBox()),
              ],
            ),
          ),
      ],
    );
  }
}

class _DailyChart extends StatelessWidget {
  const _DailyChart({required this.days});

  final List<ListingDayStats> days;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final theme = Theme.of(context);
    return Semantics(
      label: l10n.listingStatsChartLabel,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            height: 180,
            width: double.infinity,
            child: CustomPaint(
              key: const Key('listingStatsChart'),
              painter: DailyStatsPainter(
                days: days,
                viewsColor: AppColors.brand,
                phoneColor: AppColors.success,
                gridColor: theme.dividerColor,
                labelStyle: theme.textTheme.labelSmall ?? const TextStyle(fontSize: 10),
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Wrap(
            spacing: AppSpacing.md,
            children: [
              _Legend(color: AppColors.brand, label: l10n.dashboardStatViews),
              _Legend(color: AppColors.success, label: l10n.dashboardStatPhoneReveals),
            ],
          ),
        ],
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  const _Legend({required this.color, required this.label});

  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 14,
        height: 6,
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
      ),
      const SizedBox(width: AppSpacing.xs),
      Text(label, style: Theme.of(context).textTheme.bodySmall),
    ],
  );
}

/// A rounded-up scale top with 4 even steps (1, 2, 5 × 10ⁿ) — web's `niceMax`.
int niceMax(int value) {
  if (value <= 4) return 4;
  final step = value / 4;
  final magnitude = math.pow(10, (math.log(step) / math.ln10).floor()).toInt();
  final nice = [1, 2, 5, 10].map((m) => m * magnitude).firstWhere((s) => s >= step);
  return nice * 4;
}

/// Views and phone reveals per day on one scale, with a light grid and the
/// last point emphasized.
class DailyStatsPainter extends CustomPainter {
  DailyStatsPainter({
    required this.days,
    required this.viewsColor,
    required this.phoneColor,
    required this.gridColor,
    required this.labelStyle,
  });

  final List<ListingDayStats> days;
  final Color viewsColor;
  final Color phoneColor;
  final Color gridColor;
  final TextStyle labelStyle;

  static const _left = 28.0;
  static const _bottom = 18.0;

  @override
  void paint(Canvas canvas, Size size) {
    if (days.isEmpty) return;
    final top = niceMax(
      days.fold<int>(0, (m, d) => math.max(m, math.max(d.totals.views, d.totals.phoneReveals))),
    );
    final w = size.width - _left;
    final h = size.height - _bottom;
    double x(int i) => _left + (days.length == 1 ? w / 2 : i / (days.length - 1) * w);
    double y(int v) => h - v / top * h;

    final grid = Paint()
      ..color = gridColor
      ..strokeWidth = 1;
    for (var k = 0; k <= 4; k++) {
      final value = top ~/ 4 * k;
      canvas.drawLine(Offset(_left, y(value)), Offset(size.width, y(value)), grid);
      _text(canvas, '$value', Offset(0, y(value) - 6));
    }
    final every = math.max(1, (days.length / 6).ceil());
    for (var i = 0; i < days.length; i += every) {
      final d = days[i].day;
      _text(canvas, '${d.day.toString().padLeft(2, '0')}.${d.month.toString().padLeft(2, '0')}', Offset(x(i) - 12, h + 4));
    }

    void series(int Function(ListingDayStats) pick, Color color) {
      final path = Path();
      for (var i = 0; i < days.length; i++) {
        final p = Offset(x(i), y(pick(days[i])));
        i == 0 ? path.moveTo(p.dx, p.dy) : path.lineTo(p.dx, p.dy);
      }
      canvas.drawPath(
        path,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..strokeJoin = StrokeJoin.round,
      );
      canvas.drawCircle(Offset(x(days.length - 1), y(pick(days.last))), 3.5, Paint()..color = color);
    }

    series((d) => d.totals.views, viewsColor);
    series((d) => d.totals.phoneReveals, phoneColor);
  }

  void _text(Canvas canvas, String text, Offset at) {
    final painter = TextPainter(
      text: TextSpan(text: text, style: labelStyle),
      textDirection: TextDirection.ltr,
    )..layout();
    painter.paint(canvas, at);
  }

  @override
  bool shouldRepaint(DailyStatsPainter old) => old.days != days || old.viewsColor != viewsColor;
}

class _DayTable extends StatelessWidget {
  const _DayTable({required this.days});

  final List<ListingDayStats> days;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final style = Theme.of(context).textTheme.bodySmall;
    // A real table, not ListTile + trailing: the header's three labels used to take the whole
    // row on a phone ("Trailing widget consumes the entire tile width").
    Widget row(String day, List<String> cells, {TextStyle? textStyle}) => Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md, vertical: AppSpacing.xs),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(flex: 2, child: Text(day, style: textStyle)),
          for (final c in cells)
            Expanded(
              flex: 2,
              child: Text(c, style: textStyle, textAlign: TextAlign.end, softWrap: true),
            ),
        ],
      ),
    );
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
        child: Column(
          children: [
            // Same four figures and short headers as web's table on a phone (favourites were missing here).
            row(
              l10n.listingStatsDay,
              [l10n.statsColViews, l10n.statsColPhone, l10n.statsColFavorites, l10n.statsColInquiries],
              textStyle: style,
            ),
            const Divider(height: 1),
            for (final d in days.reversed)
              row(
                '${d.day.day.toString().padLeft(2, '0')}.${d.day.month.toString().padLeft(2, '0')}',
                ['${d.totals.views}', '${d.totals.phoneReveals}', '${d.totals.favorites}', '${d.totals.inquiries}'],
              ),
          ],
        ),
      ),
    );
  }
}
