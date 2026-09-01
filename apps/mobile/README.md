# Avtoline Mobile

Flutter application for the Avtoline marketplace.

## Toolchain

- Flutter `3.44.9` (stable)
- Dart `3.12.2`
- Android and iOS targets

The Flutter version is pinned in `.fvmrc`. Use that version through FVM when it
is available, or install the exact stable SDK version directly.

## Run

```bash
# From repo root — starts backend + web + mobile app (when a simulator/device is available)
npm run dev

# Flutter only (backend must already be on :8080)
npm run dev:mobile

# Web stack only
npm run dev:web
```

Direct Flutter commands (same as dev:mobile uses):

```bash
flutter run --flavor dev -t lib/main_dev.dart
flutter run --flavor staging -t lib/main_staging.dart
flutter run --flavor production -t lib/main_production.dart
```

Android application IDs are `az.avtoline.app.dev`, `az.avtoline.app.staging`, and
`az.avtoline.app`. iOS uses matching `dev`, `staging`, and `production` schemes and bundle IDs.
The development URL targets Android Emulator host alias `10.0.2.2` and iOS simulator loopback
`127.0.0.1`. Neither resolves back to the dev machine from a physical device — pass its LAN IP
instead:

```bash
flutter run --flavor dev -t lib/main_dev.dart --dart-define=API_HOST=192.168.1.13 -d <device-id>
```

Regenerate the iOS flavor project after a Flutter scaffold migration:

```bash
cd apps/mobile/ios
bundle install
bundle exec ruby ../../../scripts/configure-mobile-ios-flavors.rb
```

Generate typed routes after route changes:

```bash
dart run build_runner build
```

## Test

Unit and widget tests (fast, no device needed):

```bash
flutter test
```

Golden (pixel-diff) tests live alongside their widget tests as
`*_golden_test.dart`, comparing against PNGs checked into a sibling
`<test_file_name>/` directory. They run as part of `flutter test` above.
After an intentional layout change, regenerate the baseline and review the
diff before committing it:

```bash
flutter test --update-goldens test/path/to/some_golden_test.dart
```

Goldens are only meaningful compared on a matching render environment —
font rasterization differs between macOS and Linux, so generate and check
them on whichever machine is authoritative for that test (this repo's
goldens are generated on macOS).

Integration (E2E) tests in `integration_test/` drive a real compiled build
against a real device/simulator and a real backend. Start the dev backend
first, then, with a device booted (`flutter devices` to list IDs):

```bash
flutter test integration_test/some_flow_test.dart -d <device-id>
```

`critical_flows_test.dart` additionally requires the backend to run with
`OTP_EXPOSE_CODE=true` so it can capture the OTP without a real SMS.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for dependency boundaries.

The API package is generated from the backend contract. From the repository root run:

```bash
scripts/generate-mobile-api.sh
```

Never modify `packages/avtoline_mobile_api` by hand.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Learn Flutter](https://docs.flutter.dev/get-started/learn-flutter)
- [Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Flutter learning resources](https://docs.flutter.dev/reference/learning-resources)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
