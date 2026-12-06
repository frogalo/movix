#!/usr/bin/env bash
# Server-side deploy for movix. Run on the VPS by /usr/local/bin/movix-deploy
# (triggered by .github/workflows/deploy.yml) after the repo is reset to
# origin/main. Rebuilds the image, swaps the
# container, and exits non-zero if the app does not come back healthy.
set -euo pipefail
cd "$(dirname "$0")/.."

SHA="${1:-$(git rev-parse HEAD)}"
echo "==> Deploying movix ${SHA:0:7}"

docker compose build movix
docker compose up -d movix

echo "==> Waiting for health check"
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null --max-time 5 http://127.0.0.1:3014/; then
    echo "==> movix is up (${SHA:0:7})"
    # Keep disk in check: drop superseded images and build cache older than a week.
    docker image prune -f >/dev/null
    docker builder prune -f --filter until=168h >/dev/null
    exit 0
  fi
  sleep 4
done

echo "!! movix did not become healthy; recent logs:" >&2
docker compose logs --tail 80 movix >&2
exit 1
