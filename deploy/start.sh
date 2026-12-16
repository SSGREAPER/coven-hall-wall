#!/bin/sh
# Hosted start: seed an empty database, set the two sign-ins from the host's secret env, then serve.
# Nothing secret lives in the repo. COVEN_SECRET_DADDY and COVEN_SECRET_LITTLEONE arrive as host secrets.
set -e
mkdir -p /app/var
if [ ! -f /app/var/burrow.sqlite ]; then
  bun server/seed.ts
  rm -f /app/var/initial-credentials.txt
  for pair in daddy:DADDY little-one:LITTLEONE; do
    slug="${pair%%:*}"
    val="$(printenv "COVEN_SECRET_${pair##*:}" || true)"
    if [ -n "$val" ]; then bun server/seed.ts --set-secret "$slug" "$val" >/dev/null; fi
  done
fi
exec bun server/index.ts
