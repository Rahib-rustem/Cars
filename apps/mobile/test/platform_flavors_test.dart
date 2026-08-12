import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Android flavors use the accepted identifiers and minimum SDK', () {
    final gradle = File('android/app/build.gradle.kts').readAsStringSync();

    expect(gradle, contains('applicationId = "az.avtoline.app"'));
    expect(gradle, contains('applicationIdSuffix = ".dev"'));
    expect(gradle, contains('applicationIdSuffix = ".staging"'));
    expect(gradle, contains('minSdk = 28'));
  });

  test('iOS schemes use accepted identifiers and build configurations', () {
    final project = File(
      'ios/Runner.xcodeproj/project.pbxproj',
    ).readAsStringSync();
    expect(
      project,
      contains('PRODUCT_BUNDLE_IDENTIFIER = az.avtoline.app.dev;'),
    );
    expect(
      project,
      contains('PRODUCT_BUNDLE_IDENTIFIER = az.avtoline.app.staging;'),
    );
    expect(project, contains('PRODUCT_BUNDLE_IDENTIFIER = az.avtoline.app;'));
    expect(project, isNot(contains('IPHONEOS_DEPLOYMENT_TARGET = 13.0')));

    for (final flavor in const ['dev', 'staging', 'production']) {
      final scheme = File(
        'ios/Runner.xcodeproj/xcshareddata/xcschemes/$flavor.xcscheme',
      ).readAsStringSync();
      expect(scheme, contains('buildConfiguration = "Debug-$flavor"'));
      expect(scheme, contains('buildConfiguration = "Release-$flavor"'));
    }
  });

  test('mobile platforms declare verified Avtoline listing links', () {
    final androidManifest = File(
      'android/app/src/main/AndroidManifest.xml',
    ).readAsStringSync();
    final iosEntitlements = File(
      'ios/Runner/Runner.entitlements',
    ).readAsStringSync();

    expect(androidManifest, contains('android:autoVerify="true"'));
    expect(androidManifest, contains('android:host="avtoline.az"'));
    expect(androidManifest, contains('android:pathPrefix="/elanlar/"'));
    expect(iosEntitlements, contains('applinks:avtoline.az'));
  });
}
