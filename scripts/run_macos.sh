#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ -x "$SKILL_ROOT/.venv/bin/python" ]; then
  PY_BIN="$SKILL_ROOT/.venv/bin/python"
elif command -v python3 >/dev/null 2>&1; then
  PY_BIN="$(command -v python3)"
else
  echo "ERROR: Python 3.9+ not found. Please install Python 3 and run scripts/setup_env.py."
  exit 1
fi

exec "$PY_BIN" "$SCRIPT_DIR/create_pmv.py" "$@"
