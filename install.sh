#!/usr/bin/env bash
set -euo pipefail

PLUGIN_NAME="agy-christmas-candy"
REPOSITORY="xuanx991/agy-christmas-candy"
PLUGIN_ROOT="${HOME}/.gemini/config/plugins"
TARGET_DIR="${PLUGIN_ROOT}/${PLUGIN_NAME}"
SCRIPT_PATH="${BASH_SOURCE[0]:-$0}"
SOURCE_DIR="$(CDPATH= cd -- "$(dirname -- "${SCRIPT_PATH}")" 2>/dev/null && pwd || true)"
WORK_DIR=""
STAGE_DIR=""

cleanup() {
  if [[ -n "${WORK_DIR}" && -d "${WORK_DIR}" ]]; then rm -rf "${WORK_DIR}"; fi
  if [[ -n "${STAGE_DIR}" && -d "${STAGE_DIR}" ]]; then rm -rf "${STAGE_DIR}"; fi
}
trap cleanup EXIT

if [[ ! -f "${SOURCE_DIR}/plugin.json" || ! -f "${SOURCE_DIR}/sidecars/christmas_candy/server.mjs" ]]; then
  for command in curl tar; do
    if ! command -v "${command}" >/dev/null 2>&1; then
      echo "Error: ${command} is required for remote installation." >&2
      exit 1
    fi
  done
  WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/${PLUGIN_NAME}.XXXXXX")"
  curl -fsSL "https://github.com/${REPOSITORY}/archive/refs/heads/main.tar.gz" -o "${WORK_DIR}/source.tar.gz"
  mkdir -p "${WORK_DIR}/source"
  tar -xzf "${WORK_DIR}/source.tar.gz" -C "${WORK_DIR}/source"
  SOURCE_DIR=""
  for directory in "${WORK_DIR}/source"/*; do
    if [[ -f "${directory}/plugin.json" ]]; then
      SOURCE_DIR="${directory}"
      break
    fi
  done
  if [[ -z "${SOURCE_DIR}" ]]; then
    echo "Error: the downloaded archive does not contain plugin.json." >&2
    exit 1
  fi
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 22 or newer is required by the Antigravity sidecar." >&2
  exit 1
fi
if [[ -L "${TARGET_DIR}" ]]; then
  echo "Error: refusing to replace symlink ${TARGET_DIR}." >&2
  exit 1
fi

mkdir -p "${PLUGIN_ROOT}"
STAGE_DIR="$(mktemp -d "${PLUGIN_ROOT}/.${PLUGIN_NAME}.install.XXXXXX")"
cp "${SOURCE_DIR}/plugin.json" "${STAGE_DIR}/"
cp -R "${SOURCE_DIR}/sidecars" "${STAGE_DIR}/"
cp -R "${SOURCE_DIR}/src" "${STAGE_DIR}/"
cp "${SOURCE_DIR}/install.sh" "${SOURCE_DIR}/uninstall.sh" "${SOURCE_DIR}/README.md" "${SOURCE_DIR}/LICENSE" "${SOURCE_DIR}/preview.html" "${STAGE_DIR}/"
chmod +x "${STAGE_DIR}/install.sh" "${STAGE_DIR}/uninstall.sh"
node --check "${STAGE_DIR}/src/christmas-candy.js"
node --check "${STAGE_DIR}/sidecars/christmas_candy/runtime.mjs"
node --check "${STAGE_DIR}/sidecars/christmas_candy/server.mjs"

if [[ -d "${TARGET_DIR}" ]]; then rm -rf "${TARGET_DIR}"; fi
mv "${STAGE_DIR}" "${TARGET_DIR}"
STAGE_DIR=""

echo "Installed ${PLUGIN_NAME} to ${TARGET_DIR}"
echo "Restart Antigravity to load the plugin. AGY Beautify does not need to be changed."
