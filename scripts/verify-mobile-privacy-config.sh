#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
manifest="$repo_root/apps/mobile/android/app/src/main/AndroidManifest.xml"
plist="$repo_root/apps/mobile/ios/Runner/Info.plist"
pubspec="$repo_root/apps/mobile/pubspec.yaml"

for dependency in firebase_analytics firebase_crashlytics firebase_performance; do
  grep -q "^  ${dependency}:" "$pubspec"
done

grep -A1 'firebase_analytics_collection_enabled' "$manifest" | grep -q 'android:value="false"'
grep -A1 'firebase_crashlytics_collection_enabled' "$manifest" | grep -q 'android:value="false"'
grep -A1 'firebase_performance_collection_enabled' "$manifest" | grep -q 'android:value="false"'

for key in \
  FIREBASE_ANALYTICS_COLLECTION_ENABLED \
  FirebaseCrashlyticsCollectionEnabled \
  FirebasePerformanceCollectionEnabled; do
  grep -A1 "<key>${key}</key>" "$plist" | grep -q '<false/>'
done

if git -C "$repo_root" ls-files | grep -Eq \
  '(^|/)(google-services\.json|GoogleService-Info\.plist|.*service-account.*\.json)$'; then
  echo "Firebase credential/config file must be provisioned by CI, not committed." >&2
  exit 1
fi

