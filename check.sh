#!/bin/sh
set -eu
npm run build
node server.js &
pid=$!
trap 'kill "$pid" || true' EXIT
for i in $(seq 1 25); do
  if curl -fs http://127.0.0.1:8771/openapi.json >/dev/null; then break; fi
  sleep 1
done
python tests/browser.py
