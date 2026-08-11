#!/usr/bin/env bash
# One-liner to set the README GitHub badge to your real repo slug.
# Usage:  bash scripts/set_repo_slug.sh <owner> <repo>
# Example: bash scripts/set_repo_slug.sh jubertborra potipot-gateway
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "Usage: $0 <github-owner> <github-repo>"
  exit 1
fi

OWNER="$1"
REPO="$2"

sed -i.bak "s#github.com/OWNER/REPO#github.com/${OWNER}/${REPO}#g" README.md
rm -f README.md.bak

echo "README badge now points at github.com/${OWNER}/${REPO}"
grep -n "actions/workflows/tests.yml" README.md || true
