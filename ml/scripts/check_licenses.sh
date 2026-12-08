#!/usr/bin/env bash
# Fails if any installed dependency has a licence outside the allow-list (docs/ml/adr/0005-licensing-policy.md).
# Partial matching: "LGPL" accepts LGPL-x.y but never GPL/AGPL; "BSD" accepts BSD-2/3-Clause.
set -euo pipefail
cd "$(dirname "$0")/.."

ALLOWED="MIT;BSD;Apache;PSF;Python Software Foundation;ISC;MPL;Mozilla Public License;LGPL;Unlicense"

uv run pip-licenses \
  --partial-match \
  --allow-only="$ALLOWED" \
  --ignore-packages avtoline-ml \
  --format=plain >/dev/null

echo "licences OK"
