import 'dart:io';

import 'package:crypto/crypto.dart';

/// Content hash of a picked file, used to catch the same photo being added
/// twice (as a duplicate cover, or as both the logo and a cover) before it
/// ever reaches the network — remote URLs differ per upload even for
/// identical bytes, so this has to run on the local file (2026-09-05,
/// istifadəçi: "eyni şəkili duplicate örtük şəkili kimi upload etməyə icazə
/// vermə").
Future<String> imageContentHash(File file) async =>
    md5.convert(await file.readAsBytes()).toString();
