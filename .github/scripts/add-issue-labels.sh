#!/usr/bin/env bash
set -euo pipefail

type_labels=("bug" "feature request" "support request")

allowed=(
  "${type_labels[@]}"
  "core" "docs" "preview" "shared" "icons" "scss" "javascript"
  "accessibility"
)

contains() {
  local needle="$1"
  shift

  for item in "$@"; do
    if [[ "$item" == "$needle" ]]; then
      return 0
    fi
  done

  return 1
}

if [[ ! "${ISSUE_NUMBER:-}" =~ ^[0-9]+$ ]]; then
  echo "ISSUE_NUMBER must be a number" >&2
  exit 1
fi

if [[ $# -eq 0 ]]; then
  echo "Usage: $0 <label>..." >&2
  exit 1
fi

new_types=0

for label in "$@"; do
  if ! contains "$label" "${allowed[@]}"; then
    echo "Label not allowed: $label" >&2
    exit 1
  fi

  if contains "$label" "${type_labels[@]}"; then
    new_types=$((new_types + 1))
  fi
done

if [[ $new_types -gt 1 ]]; then
  echo "Use at most one type label: ${type_labels[*]}" >&2
  exit 1
fi

# An issue template may already have set a type label. Keep it and skip ours.
has_type=false

while IFS= read -r existing; do
  if contains "$existing" "${type_labels[@]}"; then
    has_type=true
  fi
done < <(gh issue view "$ISSUE_NUMBER" --repo "$GITHUB_REPOSITORY" --json labels --jq '.labels[].name')

args=()

for label in "$@"; do
  if [[ "$has_type" == true ]] && contains "$label" "${type_labels[@]}"; then
    echo "Skipped \"$label\": the issue already has a type label"
    continue
  fi

  args+=(--add-label "$label")
done

if [[ ${#args[@]} -eq 0 ]]; then
  echo "No labels to add"
  exit 0
fi

gh issue edit "$ISSUE_NUMBER" --repo "$GITHUB_REPOSITORY" "${args[@]}"
