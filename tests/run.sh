#!/bin/bash
# 사용법: bash tests/run.sh   (사전 준비: pip install playwright, mkdir -p /tmp/peer && cd /tmp/peer && npm i peer)
set -e
D="$(cd "$(dirname "$0")/.." && pwd)"
python3 "$D/src/build.py"; node "$D/tests/engine.js" 100
[ -d /tmp/peer/node_modules/peer ] || { mkdir -p /tmp/peer && (cd /tmp/peer && npm init -y >/dev/null && npm i peer >/dev/null); }
(cd /tmp/peer && exec node -e "require('peer').PeerServer({port:9000,host:'127.0.0.1',path:'/'})") & A=$!
(cd "$D" && exec python3 -m http.server 8090 --bind 127.0.0.1 >/dev/null 2>&1) & B=$!
trap 'kill $A $B 2>/dev/null' EXIT
sleep 2; python3 "$D/tests/play.py"
