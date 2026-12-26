#!/usr/bin/env bash
set -euo pipefail

case "${NEXT_PUBLIC_BOSS_PREVIEW_SURFACE-}" in
  platform) expected_host=boss-round10-platform-preview.netlify.app ;;
  bossplus) expected_host=boss-round10-bossplus-preview.netlify.app ;;
  *) echo 'An explicit BOSS preview surface is required.' >&2; exit 1 ;;
esac

# For the portal review, check-env validates the site, branch, review ID,
# exact URL, checkout and staging project together before Next starts.
if [[ "${CONTEXT-}" == deploy-preview && "${NEXT_PUBLIC_BOSS_PREVIEW_SURFACE-}" == platform &&
      ( "${HEAD:-${BRANCH-}}" == codex/boss-hosted-acceptance-20261225 || "${HEAD:-${BRANCH-}}" == codex/boss-portal-structure ) ]]; then
  exec npm run build
fi

if [[ "${NETLIFY-}" == true && "${BOSS_PLATFORM_ORIGIN-}" != "https://$expected_host" ]]; then
  echo "The protected preview requires https://$expected_host." >&2
  exit 1
fi

commit="$(git rev-parse --verify HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then
  echo 'The protected preview requires a clean Git checkout.' >&2
  exit 1
fi
if [[ "${NETLIFY-}" == true && ( "${COMMIT_REF-}" != "$commit" || ! "${DEPLOY_ID-}" =~ ^[0-9a-f]{24}$ ) ]]; then
  echo 'Netlify must supply the matching checkout SHA and deploy ID.' >&2
  exit 1
fi

export COMMIT_REF="$commit"
echo "Building $NEXT_PUBLIC_BOSS_PREVIEW_SURFACE preview from $COMMIT_REF"
exec npm run build
