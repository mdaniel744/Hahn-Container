#!/usr/bin/env bash
# Invoked by deploy/webhook-server.cjs on a verified push to DEPLOY_BRANCH, or by hand.
# Only ever touches /var/www/hahn-container and the pm2 process "hahn-container".
set -euo pipefail

cd "$(dirname "$0")/.."
BRANCH="${DEPLOY_BRANCH:-main}"

# One deploy at a time.
exec 9>/tmp/hahn-container-deploy.lock
flock -n 9 || { echo "Another deploy is running, skipping."; exit 0; }

echo "Pulling latest ${BRANCH}..."
git fetch origin "${BRANCH}"
git checkout "${BRANCH}"
git pull --ff-only origin "${BRANCH}"

# var/ holds the SQLite orders, quotes and receipts plus var/staff.key. It is gitignored,
# so pulls never touch it; make sure it exists, is private, and has a staff key.
mkdir -p var && chmod 700 var
node --input-type=module -e "const {secret}=await import('./lib/staff.mjs');secret()" 2>/dev/null

echo "Installing dependencies..."
npm ci --include=dev

# Refreshes the content pages only (the SQLite "resources" table).
# Orders, quotes, contacts, inbox and approvals are left untouched. Products come from Supabase.
echo "Importing content pages..."
npm run import

echo "Building..."
export SITE_URL=https://hahncontainer.de
export SITE_INDEXING=true
npm run build

echo "Restarting pm2 process..."
pm2 restart hahn-container --update-env

echo "Deploy complete."
