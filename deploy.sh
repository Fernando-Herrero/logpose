#!/usr/bin/env bash
set -euo pipefail
cd ~/logpose

git pull --ff-only
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
# Caddy solo lee su Caddyfile al arrancar.
docker compose -f docker-compose.prod.yml restart caddy
docker image prune -f
