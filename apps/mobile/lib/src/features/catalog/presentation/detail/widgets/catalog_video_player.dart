import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

class CatalogVideoPlayer extends StatefulWidget {
  const CatalogVideoPlayer({
    required this.url,
    required this.active,
    super.key,
  });

  final String url;
  final bool active;

  @override
  State<CatalogVideoPlayer> createState() => _CatalogVideoPlayerState();
}

class _CatalogVideoPlayerState extends State<CatalogVideoPlayer>
    with WidgetsBindingObserver {
  VideoPlayerController? _controller;
  Object? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initialize();
  }

  @override
  void didUpdateWidget(CatalogVideoPlayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url) {
      _disposeController();
      _initialize();
    } else if (!widget.active) {
      _controller?.pause();
    }
  }

  Future<void> _initialize() async {
    try {
      final controller = VideoPlayerController.networkUrl(
        Uri.parse(widget.url),
      );
      _controller = controller;
      await controller.initialize();
      await controller.setLooping(true);
      if (!mounted) {
        await controller.dispose();
        return;
      }
      setState(() {});
    } on Object catch (error) {
      if (mounted) setState(() => _error = error);
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) _controller?.pause();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _disposeController();
    super.dispose();
  }

  void _disposeController() {
    final controller = _controller;
    _controller = null;
    controller?.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (_error != null) {
      return const Center(child: Icon(Icons.broken_image_outlined, size: 44));
    }
    if (controller == null || !controller.value.isInitialized) {
      return const Center(child: CircularProgressIndicator());
    }
    return Stack(
      fit: StackFit.expand,
      children: [
        Center(
          child: AspectRatio(
            aspectRatio: controller.value.aspectRatio,
            child: VideoPlayer(controller),
          ),
        ),
        Center(
          child: IconButton.filledTonal(
            iconSize: 34,
            onPressed: () async {
              controller.value.isPlaying
                  ? await controller.pause()
                  : await controller.play();
              if (mounted) setState(() {});
            },
            icon: Icon(
              controller.value.isPlaying ? Icons.pause : Icons.play_arrow,
            ),
          ),
        ),
      ],
    );
  }
}
