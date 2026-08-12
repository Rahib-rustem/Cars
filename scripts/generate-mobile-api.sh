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

echo "OpenAPI: $repo_dir/docs/openapi/mobile-v1.json"
echo "Dart client: $repo_dir/backend/target/generated-mobile-api"
