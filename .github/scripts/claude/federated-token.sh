#!/usr/bin/env bash
# Exchanges the GitHub Actions OIDC token for a short-lived Claude API token
# (workload identity federation) and prints it. The IDs are not secrets.
set -euo pipefail

: "${ACTIONS_ID_TOKEN_REQUEST_URL:?the job needs permissions: id-token: write}"
: "${ANTHROPIC_FEDERATION_RULE_ID:?}"
: "${ANTHROPIC_ORGANIZATION_ID:?}"
: "${ANTHROPIC_SERVICE_ACCOUNT_ID:?}"
: "${ANTHROPIC_WORKSPACE_ID:?}"

jwt=$(curl -fsS -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" \
  "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=https://api.anthropic.com" | jq -r .value)

body=$(jq -n --arg assertion "$jwt" '{
  grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
  assertion: $assertion,
  federation_rule_id: env.ANTHROPIC_FEDERATION_RULE_ID,
  organization_id: env.ANTHROPIC_ORGANIZATION_ID,
  service_account_id: env.ANTHROPIC_SERVICE_ACCOUNT_ID,
  workspace_id: env.ANTHROPIC_WORKSPACE_ID
}')

response=$(curl -sS -X POST https://api.anthropic.com/v1/oauth/token \
  -H 'content-type: application/json' -d "$body")
token=$(jq -r '.access_token // empty' <<<"$response")

if [[ -z "$token" ]]; then
  echo "Token exchange failed: $response" >&2
  exit 1
fi

printf '%s' "$token"
