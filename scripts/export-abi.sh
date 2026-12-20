#!/usr/bin/env bash
# Rebuild the contracts and copy their ABIs into the web app as typed constants.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
(cd "$root/contracts" && forge build --deny warnings >/dev/null)
for c in BlindRFQ MockToken; do
  name="$(printf '%s' "${c:0:1}" | tr '[:upper:]' '[:lower:]')${c:1}Abi"
  node -e "
    const abi = require('$root/contracts/out/$c.sol/$c.json').abi;
    process.stdout.write('// Generated from contracts/out/$c.sol/$c.json by scripts/export-abi.sh. Do not edit.\n'
      + 'export const $name = ' + JSON.stringify(abi, null, 2) + ' as const;\n');
  " > "$root/web/src/abi/$c.ts"
done
