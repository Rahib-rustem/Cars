# Mobile dependency policy and review

Last reviewed: 2026-08-13

## Decision

The resolved Flutter dependency graph contains no package reported by pub.dev as
discontinued, retracted, or affected by a known security advisory. Direct
third-party dependencies use permissive MIT or BSD-style licenses. No copyleft,
source-available, or non-commercial dependency is approved for the mobile app.

The generated `avtoline_mobile_api` package is first-party code and is not
published independently. Flutter SDK dependencies inherit the Flutter SDK's
BSD-style licensing. Exact transitive versions and integrity hashes are retained
in `pubspec.lock` and must be committed.

## Direct dependency register

| Package | Resolved | Purpose | License | Maintenance decision |
| --- | --- | --- | --- | --- |
| `flutter_riverpod` | 3.4.2 | State management and DI | MIT | Current and actively maintained; upgraded during this review. |
| `go_router` | 17.5.0 | Typed navigation runtime | BSD-style | Current; maintained by the Flutter team. |
| `dio` | 5.11.0 | HTTP transport | MIT | Current and actively maintained. |
| `flutter_secure_storage` | 10.3.1 | Platform-backed secret storage | BSD 3-Clause | Latest stable version compatible with the pinned Flutter/Android SDK toolchain; 11.0.0 requires compile SDK 37. |
| `connectivity_plus` | 7.3.1 | Network reachability signal | BSD 3-Clause | Current; maintained by Flutter Community. |
| `logging` | 1.3.0 | Structured application logging | BSD 3-Clause | Stable and maintained by the Dart team. |
| `intl` | 0.20.2 | Localization support | BSD 3-Clause | Latest resolvable version; Flutter 3.44.9 pins this version. |
| `cupertino_icons` | 1.0.9 | iOS-style icon font | MIT | Current; maintained by the Flutter team. |
| `flutter_lints` | 6.0.0 | Static-analysis baseline | BSD-style | Current; maintained by the Flutter team. |
| `build_runner` | 2.15.1 | Code generation | BSD 3-Clause | Latest resolvable version; 2.16.0 requires `meta` newer than Flutter 3.44.9 permits. |
| `go_router_builder` | 4.4.0 | Typed route generation | BSD-style | Current; maintained by the Flutter team. |
| `permission_handler` | 13.0.1 | Cross-platform OS settings redirect for the denied push-notification state | MIT | Current; verified publisher (baseflow.com), actively maintained, no open advisories at review time. |

SDK packages (`flutter`, `flutter_localizations`, `flutter_test`, and
`integration_test`) follow the pinned Flutter 3.44.9 toolchain.

## Enforcement and review cadence

- CI runs `scripts/audit-mobile-dependencies.dart` after dependency resolution
  and fails for discontinued, retracted, or advisory-affected resolved packages.
- `pubspec.lock` changes require review together with `pubspec.yaml` changes.
- Re-run the review quarterly, before each production release, and immediately
  when a security alert affects Dart, Flutter, CocoaPods, or Gradle dependencies.
- A major-version upgrade requires analyze, unit/widget tests, generated-code
  drift checks, Android build, iOS simulator build, and integration smoke tests.
- New licenses outside MIT, Apache-2.0, and BSD-style families require explicit
  legal approval before merge.

The CI advisory check complements, but does not replace, release-time review of
native Gradle/CocoaPods resolution and the official package license files.
