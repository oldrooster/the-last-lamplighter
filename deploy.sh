#!/usr/bin/env bash
# Test, build and push the game's Docker image.
#   ./deploy.sh            test, build and push
#   ./deploy.sh --no-push  test and build only
# The registry comes from .env (see .env.example).
set -euo pipefail
cd "$(dirname "$0")"

push=true
case "${1:-}" in
  '') ;;
  --no-push) push=false ;;
  *) echo "Usage: ./deploy.sh [--no-push]" >&2; exit 2 ;;
esac

if [[ ! -f .env ]]; then
  echo "No .env file. Copy .env.example to .env and set REGISTRY." >&2
  exit 1
fi
set -a; source .env; set +a
: "${REGISTRY:?Set REGISTRY in .env}"
name="$REGISTRY/${IMAGE:-the-last-lamplighter}"

# Tag with the commit, so any image can be traced back to its code.
tag="$(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then
  tag="$tag-dirty"
  echo "Note: there are uncommitted changes, so this is tagged $tag."
fi

echo "Testing"
node --test

echo "Building $name:$tag"
docker build -t "$name:$tag" -t "$name:latest" .

if ! $push; then
  echo "Built, not pushed."
  exit 0
fi

echo "Pushing"
docker push "$name:$tag"
docker push "$name:latest"
echo "Done: $name:$tag"
