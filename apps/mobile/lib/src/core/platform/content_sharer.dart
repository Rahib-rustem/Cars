import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';

abstract interface class ContentSharer {
  Future<bool> share({required String title, required Uri uri});
}

final class NativeContentSharer implements ContentSharer {
  const NativeContentSharer();

  @override
  Future<bool> share({required String title, required Uri uri}) async {
    final result = await SharePlus.instance.share(
      ShareParams(text: '$title\n$uri', subject: title),
    );
    return result.status != ShareResultStatus.unavailable;
  }
}

final contentSharerProvider = Provider<ContentSharer>(
  (ref) => const NativeContentSharer(),
);
