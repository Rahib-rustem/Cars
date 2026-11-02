import 'dart:io';

import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

enum _Handle { start, end }

String _formatTime(double seconds) {
  final total = seconds.isFinite ? seconds.round().clamp(0, 999999) : 0;
  final m = total ~/ 60;
  final s = total % 60;
  return '$m:${s.toString().padLeft(2, '0')}';
}

/// Lets the user pick which part of an over-length video to keep — the
/// server enforces the same [minVideoSeconds, maxVideoSeconds] window (see
/// backend MediaService.resolveVideoTrim). A single timeline with two
/// draggable handles, same familiar video-editor pattern web's
/// VideoTrimModal uses, so the user can see and hear what they're cutting
/// rather than typing in blind numbers.
///
/// Pushed full-screen (not a sheet/dialog) because dragging two handles
/// over a looping preview needs real room on a phone's width — returns
/// `true` via [Navigator.pop] once the trim has been confirmed AND really
/// uploaded, `false`/`null` on cancel.
class ListingVideoTrimScreen extends StatefulWidget {
  const ListingVideoTrimScreen({
    required this.asset,
    required this.onConfirm,
    super.key,
  });

  final ListingMediaAsset asset;

  /// Mirrors web's VideoTrimModal.onConfirm: stays awaited for exactly as
  /// long as the real upload (and, server-side, the ffmpeg trim) takes.
  /// Returns whether it actually succeeded — a `false` keeps this screen
  /// open with an inline retry instead of popping on a failure.
  final Future<bool> Function(double trimStartSeconds, double trimEndSeconds)
  onConfirm;

  @override
  State<ListingVideoTrimScreen> createState() =>
      _ListingVideoTrimScreenState();
}

class _ListingVideoTrimScreenState extends State<ListingVideoTrimScreen> {
  late final double _durationSeconds =
      widget.asset.durationSeconds ?? ListingMediaAsset.maxVideoSeconds;
  static const _minLength = ListingMediaAsset.minVideoSeconds;
  static const _maxLength = ListingMediaAsset.maxVideoSeconds;

  late VideoPlayerController _controller;
  late double _start = 0;
  late double _end = _durationSeconds.clamp(0, _maxLength);
  _Handle? _dragging;
  bool _submitting = false;
  bool _submitFailed = false;
  final _trackKey = GlobalKey();

  @override
  void initState() {
    super.initState();
    _controller = VideoPlayerController.file(File(widget.asset.path))
      ..addListener(_onTick)
      ..initialize().then((_) {
        if (mounted) setState(() {});
      });
  }

  @override
  void dispose() {
    _controller.removeListener(_onTick);
    _controller.dispose();
    super.dispose();
  }

  /// No native scrub bar exists here — the only seeks that happen are the
  /// drag handlers below and this loop-back, so this never races a
  /// user-initiated seek the way an onSeeking clamp would.
  void _onTick() {
    final position = _controller.value.position.inMilliseconds / 1000.0;
    if (_controller.value.isPlaying && position >= _end) {
      _controller.seekTo(Duration(milliseconds: (_start * 1000).round()));
    }
  }

  void _togglePlay() {
    if (_controller.value.isPlaying) {
      _controller.pause();
    } else {
      final position = _controller.value.position.inMilliseconds / 1000.0;
      if (position < _start || position >= _end) {
        _controller.seekTo(Duration(milliseconds: (_start * 1000).round()));
      }
      _controller.play();
    }
    setState(() {});
  }

  void _setStart(double value) {
    final clampedStart = value.clamp(0, _durationSeconds - _minLength);
    var nextEnd = _end;
    if (nextEnd - clampedStart > _maxLength) nextEnd = clampedStart + _maxLength;
    if (nextEnd - clampedStart < _minLength) {
      nextEnd = (clampedStart + _minLength).clamp(0, _durationSeconds);
    }
    setState(() {
      _start = clampedStart.toDouble();
      _end = nextEnd.toDouble();
    });
    _controller.seekTo(Duration(milliseconds: (_start * 1000).round()));
  }

  void _setEnd(double value) {
    final clampedEnd = value.clamp(_minLength, _durationSeconds);
    var nextStart = _start;
    if (clampedEnd - nextStart > _maxLength) nextStart = clampedEnd - _maxLength;
    if (clampedEnd - nextStart < _minLength) {
      nextStart = (clampedEnd - _minLength).clamp(0, _durationSeconds);
    }
    setState(() {
      _start = nextStart.toDouble();
      _end = clampedEnd.toDouble();
    });
    _controller.seekTo(Duration(milliseconds: (_end * 1000).round()));
  }

  double _timeFromLocalX(double localX) {
    final box = _trackKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || box.size.width <= 0) return 0;
    final ratio = (localX / box.size.width).clamp(0.0, 1.0);
    return ratio * _durationSeconds;
  }

  Future<void> _handleConfirm() async {
    setState(() {
      _submitting = true;
      _submitFailed = false;
    });
    final ok = await widget.onConfirm(_start, _end);
    if (!mounted) return;
    if (ok) {
      Navigator.of(context).pop(true);
      return;
    }
    setState(() {
      _submitting = false;
      _submitFailed = true;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final selectedLength = _end - _start;
    final outOfRange = selectedLength < _minLength || selectedLength > _maxLength;
    final position = _controller.value.position.inMilliseconds / 1000.0;
    final relativePosition = (position - _start).clamp(0, selectedLength);
    final startPct = _durationSeconds > 0 ? _start / _durationSeconds : 0.0;
    final endPct = _durationSeconds > 0 ? _end / _durationSeconds : 0.0;

    return PopScope(
      canPop: !_submitting,
      child: Scaffold(
        appBar: AppBar(title: Text(l10n.listingMediaTrimTitle)),
        // Confirm/cancel live in bottomNavigationBar, not inline after a
        // Spacer — pinned at their own natural height so they're always
        // thumb-reachable without stretching the content above into a
        // large dead gap on a tall phone (a real issue only a screenshot
        // on an actual device caught, not any unit test).
        body: SafeArea(
          bottom: false,
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  l10n.listingMediaTrimDescription(
                    _maxLength.round().toString(),
                  ),
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.mutedInk,
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                if (_submitting)
                  Container(
                    padding: const EdgeInsets.all(AppSpacing.sm),
                    margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                    decoration: BoxDecoration(
                      color: AppColors.brand.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(AppRadii.md),
                    ),
                    child: Text(
                      l10n.listingMediaTrimProcessingHint,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                if (_submitFailed)
                  Container(
                    padding: const EdgeInsets.all(AppSpacing.sm),
                    margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.error.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(AppRadii.md),
                    ),
                    child: Text(
                      l10n.listingMediaTrimFailed,
                      style: TextStyle(color: Theme.of(context).colorScheme.error),
                    ),
                  ),
                AspectRatio(
                  aspectRatio: 16 / 9,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(AppRadii.md),
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        ColoredBox(color: Colors.black),
                        if (_controller.value.isInitialized)
                          FittedBox(
                            fit: BoxFit.contain,
                            child: SizedBox(
                              width: _controller.value.size.width,
                              height: _controller.value.size.height,
                              child: VideoPlayer(_controller),
                            ),
                          ),
                        Positioned.fill(
                          child: Material(
                            color: Colors.transparent,
                            child: InkWell(
                              onTap: _submitting ? null : _togglePlay,
                              child: Center(
                                child: _controller.value.isPlaying
                                    ? const SizedBox.shrink()
                                    : CircleAvatar(
                                        backgroundColor: Colors.black54,
                                        radius: 28,
                                        child: const Icon(
                                          Icons.play_arrow,
                                          color: Colors.white,
                                          size: 28,
                                        ),
                                      ),
                              ),
                            ),
                          ),
                        ),
                        Positioned(
                          bottom: 8,
                          left: 8,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            color: Colors.black54,
                            child: Text(
                              '${_formatTime(relativePosition.toDouble())} / ${_formatTime(selectedLength)}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontFeatures: [FontFeature.tabularFigures()],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(_formatTime(_start), style: Theme.of(context).textTheme.labelSmall),
                    Text(
                      l10n.listingMediaTrimSelected(
                        selectedLength.round().toString(),
                        _maxLength.round().toString(),
                      ),
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: outOfRange
                            ? Theme.of(context).colorScheme.error
                            : null,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(_formatTime(_end), style: Theme.of(context).textTheme.labelSmall),
                  ],
                ),
                const SizedBox(height: AppSpacing.sm),
                SizedBox(
                  height: 56,
                  child: LayoutBuilder(
                    builder: (context, constraints) {
                      return Stack(
                        children: [
                          Container(
                            key: _trackKey,
                            decoration: BoxDecoration(
                              color: AppColors.canvas,
                              borderRadius: BorderRadius.circular(AppRadii.sm),
                            ),
                          ),
                          Positioned(
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: startPct * constraints.maxWidth,
                            child: ColoredBox(color: Colors.black.withValues(alpha: 0.45)),
                          ),
                          Positioned(
                            right: 0,
                            top: 0,
                            bottom: 0,
                            width: (1 - endPct) * constraints.maxWidth,
                            child: ColoredBox(color: Colors.black.withValues(alpha: 0.45)),
                          ),
                          Positioned(
                            left: startPct * constraints.maxWidth,
                            width: (endPct - startPct) * constraints.maxWidth,
                            top: 0,
                            bottom: 0,
                            child: IgnorePointer(
                              child: Container(
                                decoration: BoxDecoration(
                                  border: Border(
                                    top: BorderSide(color: AppColors.brand, width: 2),
                                    bottom: BorderSide(color: AppColors.brand, width: 2),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          _handle(
                            which: _Handle.start,
                            leftFraction: startPct,
                            constraints: constraints,
                          ),
                          _handle(
                            which: _Handle.end,
                            leftFraction: endPct,
                            constraints: constraints,
                          ),
                        ],
                      );
                    },
                  ),
                ),
                const SizedBox(height: AppSpacing.xs),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('0:00', style: Theme.of(context).textTheme.labelSmall),
                    Text(
                      _formatTime(_durationSeconds),
                      style: Theme.of(context).textTheme.labelSmall,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        bottomNavigationBar: SafeArea(
          minimum: const EdgeInsets.all(AppSpacing.md),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _submitting
                      ? null
                      : () => Navigator.of(context).pop(false),
                  child: Text(l10n.listingMediaTrimCancel),
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: FilledButton(
                  onPressed: (outOfRange || _submitting) ? null : _handleConfirm,
                  child: _submitting
                      ? const SizedBox.square(
                          dimension: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : Text(l10n.listingMediaTrimConfirm),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _handle({
    required _Handle which,
    required double leftFraction,
    required BoxConstraints constraints,
  }) {
    const handleWidth = 20.0;
    final left = (leftFraction * constraints.maxWidth - handleWidth / 2).clamp(
      0.0,
      constraints.maxWidth - handleWidth,
    );
    return Positioned(
      left: left,
      top: 0,
      bottom: 0,
      width: handleWidth,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onPanStart: _submitting ? null : (_) => setState(() => _dragging = which),
        onPanUpdate: _submitting
            ? null
            : (details) {
                if (_dragging != which) return;
                final box = _trackKey.currentContext?.findRenderObject() as RenderBox?;
                if (box == null) return;
                final local = box.globalToLocal(details.globalPosition);
                final time = _timeFromLocalX(local.dx);
                which == _Handle.start ? _setStart(time) : _setEnd(time);
              },
        onPanEnd: (_) => setState(() => _dragging = null),
        child: Center(
          child: Container(
            width: _dragging == which ? 10 : 8,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.brand,
              borderRadius: BorderRadius.circular(AppRadii.sm),
            ),
          ),
        ),
      ),
    );
  }
}
