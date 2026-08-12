import 'dart:convert';
import 'dart:io';

Future<void> main() async {
  final repositoryRoot = File.fromUri(Platform.script).parent.parent;
  final mobileDirectory = Directory.fromUri(
    repositoryRoot.uri.resolve('apps/mobile/'),
  );
  final result = await Process.run('dart', const [
    'pub',
    'outdated',
    '--json',
  ], workingDirectory: mobileDirectory.path);

  if (result.exitCode != 0) {
    stderr.write(result.stderr);
    exitCode = result.exitCode;
    return;
  }

  final report = jsonDecode(result.stdout as String) as Map<String, dynamic>;
  final packages = (report['packages'] as List<dynamic>)
      .cast<Map<String, dynamic>>();
  final blocked = packages.where((package) {
    return package['isDiscontinued'] == true ||
        package['isCurrentRetracted'] == true ||
        package['isCurrentAffectedByAdvisory'] == true;
  }).toList();

  if (blocked.isNotEmpty) {
    for (final package in blocked) {
      stderr.writeln(
        '${package['package']}: discontinued=${package['isDiscontinued']}, '
        'retracted=${package['isCurrentRetracted']}, '
        'advisory=${package['isCurrentAffectedByAdvisory']}',
      );
    }
    exitCode = 1;
    return;
  }

  stdout.writeln(
    'Dependency audit passed: no resolved package is discontinued, retracted, '
    'or affected by a known pub.dev advisory.',
  );
}
