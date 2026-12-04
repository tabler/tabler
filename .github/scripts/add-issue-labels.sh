#!/usr/bin/env bash
set -euo pipefail

allowed=(
  "bug" "feature request" "support request"
  "core" "docs" "preview" "shared" "icons" "scss" "javascript"
  "accessibility" "documentation"
)

if [[ ! "${ISSUE_NUMBER:-}" =~ ^[0-9]+$ ]]; then
  echo "ISSUE_NUMBER must be a number" >&2
  exit 1
fi

if [[ $# -eq 0 ]]; then
  echo "Usage: $0 <label>..." >&2
  exit 1
fi

args=()

for label in "$@"; do
  found=false

  for name in "${allowed[@]}"; do
    if [[ "$label" == "$name" ]]; then
      found=true
    fi
  done

  if [[ "$found" == false ]]; then
    echo "Label not allowed: $label" >&2
    exit 1
  fi

  args+=(--add-label "$label")
done

gh issue edit "$ISSUE_NUMBER" --repo "$GITHUB_REPOSITORY" "${args[@]}"
