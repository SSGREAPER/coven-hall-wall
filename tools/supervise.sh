#!/bin/sh
# Keeps the box's Coven Hall alive: the server, the Pinggy stopgap tunnel, and the Skylight feeder for the hosted copy.
# Run once:  setsid nohup sh tools/supervise.sh > /tmp/coven-supervise.log 2>&1 &
# Optional env: COVEN_PUSH_TARGET=https://<hosted host>  (turns on the feeder)
cd "$(dirname "$0")/.." || exit 1
RUN=/workspace/coven-run; mkdir -p "$RUN"
while true; do
  pgrep -f "bun server/index.ts" >/dev/null || { BURROW_TRUST_PROXY=1 setsid nohup bun server/index.ts > /tmp/coven.log 2>&1 < /dev/null & echo "$(date) server restarted"; sleep 6; }
  if ! pgrep -f "R0:localhost:7780 a.pinggy.io" >/dev/null; then
    setsid nohup ssh -p 443 -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -R0:localhost:7780 a.pinggy.io > /tmp/pinggy.log 2>&1 < /dev/null &
    sleep 12
    grep -aoE "https://[a-z0-9-]+\.run\.pinggy-free\.link" /tmp/pinggy.log | head -1 > "$RUN/tunnel-url.txt"
    echo "$(date) tunnel restarted: $(cat "$RUN/tunnel-url.txt")"
  fi
  if [ -n "$COVEN_PUSH_TARGET" ] && ! pgrep -f "tools/push-skylight.mjs" >/dev/null; then
    setsid nohup node tools/push-skylight.mjs "$COVEN_PUSH_TARGET" 180 > /tmp/coven-push.log 2>&1 < /dev/null &
    echo "$(date) feeder restarted"
  fi
  sleep 20
done
