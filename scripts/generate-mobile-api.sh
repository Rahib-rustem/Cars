#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

mvn -f "$repo_dir/backend/pom.xml" \
  -Dtest=MobileOpenApiContractTest \
  -Dmobile.openapi.update=true \
  test

mvn -f "$repo_dir/backend/pom.xml" \
  -DskipTests \
  verify

generated_dir="$repo_dir/backend/target/generated-mobile-api"
mobile_package_dir="$repo_dir/apps/mobile/packages/avtoline_mobile_api"

mkdir -p "$mobile_package_dir"
rsync -a --delete "$generated_dir/" "$mobile_package_dir/"

(
  cd "$mobile_package_dir"
  dart pub get
  dart run build_runner build
  dart format lib test
  find . -type f -name '*.md' -exec perl -pi -e 's/[[:space:]]+$//' {} +
)

echo "OpenAPI: $repo_dir/docs/openapi/mobile-v1.json"
echo "Dart client: $mobile_package_dir"
