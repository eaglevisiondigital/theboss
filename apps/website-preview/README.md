# BOSS website local preview

The platform and the approved website have separate source trees. This directory holds changes to the approved website at `7a8ad03c34d070b1681ef3659d4a942efb259cbf`. The staging script reads that commit locally and applies the replacement files in `overrides/`. It verifies the supplied Boss Plus artwork and leaves both source branches alone.

From the repository root, fetch the approved source if it is missing, then create a fresh sibling directory.

```sh
git fetch origin build/approved-homepage
bash apps/website-preview/stage.sh ../boss-local-preview
cd ../boss-local-preview
npm ci --ignore-scripts --no-audit
NEXT_TELEMETRY_DISABLED=1 npm run build
npm start -- -H 127.0.0.1 -p 3655
```

Use only the local site for review. No publishing step is included.
