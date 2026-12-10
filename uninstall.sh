#!/usr/bin/env bash
set -euo pipefail

TARGET_DIR="${HOME}/.gemini/config/plugins/agy-christmas-candy"

if [[ -e "${TARGET_DIR}" || -L "${TARGET_DIR}" ]]; then
  rm -rf "${TARGET_DIR}"
  echo "Removed ${TARGET_DIR}"
else
  echo "AGY Christmas Candy is not installed at ${TARGET_DIR}"
fi

echo "Restart Antigravity to finish unloading the sidecar. AGY Beautify was not changed."
