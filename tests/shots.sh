#!/bin/bash
# 세 기기 크기로 모든 화면을 /tmp/tls/s 에 저장: bash tests/shots.sh [사건 번호]
D="$(cd "$(dirname "$0")/.." && pwd)"; python3 "$D/src/build.py"
[ -d /tmp/peer/node_modules/peer ] || { mkdir -p /tmp/peer && (cd /tmp/peer && npm init -y >/dev/null && npm i peer >/dev/null); }
(cd /tmp/peer && exec node -e "require('peer').PeerServer({port:9000,host:'127.0.0.1',path:'/'})") & A=$!
(cd "$D" && exec python3 -m http.server 8090 --bind 127.0.0.1 >/dev/null 2>&1) & B=$!
trap 'kill $A $B 2>/dev/null' EXIT
sleep 2; python3 "$D/tests/shots.py" "${1:-77}"
