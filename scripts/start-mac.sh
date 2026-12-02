#!/usr/bin/env bash
# Build and start Prelegal in Docker at http://localhost:8000
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=prelegal
CONTAINER=prelegal

docker build -t "$IMAGE" .
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true

env_args=()
[ -f .env ] && env_args=(--env-file .env)

docker run -d --name "$CONTAINER" -p 8000:8000 ${env_args[@]+"${env_args[@]}"} "$IMAGE" >/dev/null
echo "Prelegal is running at http://localhost:8000"
