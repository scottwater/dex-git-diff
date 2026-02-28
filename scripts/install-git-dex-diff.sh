#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
textconv_script="${repo_root}/bin/dex-git-diff.mjs"
attributes_file="${repo_root}/.gitattributes"
attributes_line=".dex/tasks.jsonl diff=dex-tasks"

if [[ ! -f "${textconv_script}" ]]; then
  echo "Missing ${textconv_script}" >&2
  exit 1
fi

git config diff.dex-tasks.textconv "node ${textconv_script} textconv"
git config diff.dex-tasks.cachetextconv true

if [[ ! -f "${attributes_file}" ]]; then
  printf "%s\n" "${attributes_line}" > "${attributes_file}"
elif ! grep -Fxq "${attributes_line}" "${attributes_file}"; then
  printf "%s\n" "${attributes_line}" >> "${attributes_file}"
fi

echo "Installed local Git diff driver: diff.dex-tasks"
echo "Tracked with: ${attributes_line}"
