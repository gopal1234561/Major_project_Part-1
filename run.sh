#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node -e 'if (Number(process.versions.node.split(".")[0]) < 18) {console.error("Node.js 18 or newer required (22+ recommended)."); process.exit(1)}'
cd ai-service
if [[ ! -x .venv/bin/python ]]; then python3 -m venv .venv; fi
.venv/bin/python -m pip install -q -r requirements.txt
.venv/bin/python -m pip check
if [[ ! -f .env ]]; then cp .env.example .env; fi
cd ../backend
npm ci --no-audit --no-fund
cd ../frontend
npm ci --no-audit --no-fund
npm run build
cd ../ai-service
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 &
ai_pid=$!
web_pid=""
cleanup() {
  kill "$ai_pid" ${web_pid:+"$web_pid"} 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM
cd ../backend
node src/server.js &
web_pid=$!
wait -n "$ai_pid" "$web_pid"
