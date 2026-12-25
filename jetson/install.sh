#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SYSTEMD_USER_DIR="${HOME}/.config/systemd/user"

if ! command -v uv >/dev/null 2>&1; then
  echo "uv is not installed. Install it via: curl -LsSf https://astral.sh/uv/install.sh | sh" >&2
  exit 1
fi

echo "==> Syncing Python dependencies with uv..."
(cd "${SCRIPT_DIR}" && uv sync)

if [ ! -f "${SCRIPT_DIR}/.env" ]; then
  echo "==> Creating .env from .env.example (please fill in SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY)"
  cp "${SCRIPT_DIR}/.env.example" "${SCRIPT_DIR}/.env"
fi

echo "==> Installing systemd user units into ${SYSTEMD_USER_DIR}..."
mkdir -p "${SYSTEMD_USER_DIR}"
cp "${SCRIPT_DIR}/systemd/ai-native-sentinel.service" "${SYSTEMD_USER_DIR}/"
cp "${SCRIPT_DIR}/systemd/ai-native-sentinel.timer" "${SYSTEMD_USER_DIR}/"
cp "${SCRIPT_DIR}/systemd/ai-native-runner.service" "${SYSTEMD_USER_DIR}/"

if command -v systemctl >/dev/null 2>&1; then
  systemctl --user daemon-reload
  systemctl --user enable --now ai-native-sentinel.timer
  systemctl --user enable --now ai-native-runner.service
  echo "==> Enabled ai-native-sentinel.timer and ai-native-runner.service."
  echo "    Tip: run 'sudo loginctl enable-linger $(whoami)' so timers run after logout."
else
  echo "==> systemctl not found; copied unit files without activating."
fi

echo "==> Done! Remember to run 'make build-sandboxes' once Docker is ready."
