#!/usr/bin/env bash
# Deploys BlindRFQ to BSC testnet, verifies the source on Sourcify, points the web app at it and plays one
# full sale with real encryption.
#
#   scripts/deploy-testnet.sh             the real run: needs DEPLOYER_PRIVATE_KEY in .env and about 0.0025 tBNB
#   scripts/deploy-testnet.sh --rehearse  the same steps on a local fork of BSC testnet with a throwaway key
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
readonly MIN_GAS=25000000 # deploy, four funded makers and one full sale, with about half as much again to spare
upstream="${BSC_TESTNET_RPC_URL:-https://bsc-testnet.bnbchain.org}"

if [[ "${1:-}" == "--rehearse" ]]; then
  export REHEARSAL=1 RPC_URL="http://127.0.0.1:${PORT:-8548}"
  # BNB Chain's own node drops state after about a minute, before a rehearsal ends. This one keeps it far longer.
  upstream="${BSC_TESTNET_RPC_URL:-https://bsc-testnet-rpc.publicnode.com}"
  work="$(mktemp -d)"
  anvil --port "${PORT:-8548}" --fork-url "$upstream" --chain-id 97 --base-fee 0 --silent &
  node_pid=$!
  trap 'kill "$node_pid"' EXIT
  until cast chain-id --rpc-url "$RPC_URL" >/dev/null 2>&1; do sleep 0.2; done
  DEPLOYER_PRIVATE_KEY="0x$(openssl rand -hex 32)"
  app_env="$work/env.production"
  export EVIDENCE_OUT="$work/run.json"
  export FOUNDRY_BROADCAST="$work/broadcast" # a fork must not leave records that look like a real deployment
else
  # shellcheck disable=SC1091
  set -a && . ./.env && set +a
  export RPC_URL="${BSC_TESTNET_RPC_URL:-$upstream}"
  app_env="web/.env.production"
  export EVIDENCE_OUT="$root/docs/testnet-run.json"
fi
# Foundry would offer a tip of 1 wei here, which testnet nodes do not accept, so every step uses the node's own price.
GAS_PRICE="$(cast gas-price --rpc-url "${BSC_TESTNET_RPC_URL:-$upstream}")"
export GAS_PRICE
min_wei="$(echo "$MIN_GAS * $GAS_PRICE" | bc)"
[[ "$DEPLOYER_PRIVATE_KEY" == 0x* ]] || DEPLOYER_PRIVATE_KEY="0x$DEPLOYER_PRIVATE_KEY"
export DEPLOYER_PRIVATE_KEY

if [[ "$(cast chain-id --rpc-url "$RPC_URL")" != 97 ]]; then
  echo "Refusing to continue: $RPC_URL is not BSC testnet (chain 97)" >&2
  exit 1
fi
account="$(cd web && node -e 'import("viem/accounts").then(({ privateKeyToAccount }) => console.log(privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY).address))')"
[[ -z "${REHEARSAL:-}" ]] || cast rpc --rpc-url "$RPC_URL" anvil_setBalance "$account" "$(cast to-hex "$min_wei")" >/dev/null
balance="$(cast balance "$account" --rpc-url "$RPC_URL")"
if ((balance < min_wei)); then
  echo "$account holds $(cast from-wei "$balance") tBNB and needs $(cast from-wei "$min_wei"). Fund it at https://www.bnbchain.org/en/testnet-faucet, then run this again." >&2
  exit 2
fi

echo "== Deploy from $account"
deployed="$(cd contracts && forge script script/Deploy.s.sol --rpc-url "$RPC_URL" --broadcast --slow --with-gas-price "$GAS_PRICE" --priority-gas-price "$GAS_PRICE")"
address_of() { echo "$deployed" | awk -v name="$1" '$1 == name { print $2; exit }'; }
DESK="$(address_of BlindRFQ)" BASE="$(address_of tBNBx)" QUOTE="$(address_of tUSD)"
export DESK BASE QUOTE
for address in "$DESK" "$BASE" "$QUOTE"; do
  [[ "$(cast code "$address" --rpc-url "$RPC_URL")" != 0x ]] || { echo "No code at '$address'" >&2; exit 1; }
done
echo "  desk $DESK"
echo "  tBNBx $BASE"
echo "  tUSD $QUOTE"
printf 'VITE_DESK_ADDRESS=%s\nVITE_BASE_ADDRESS=%s\nVITE_QUOTE_ADDRESS=%s\n' "$DESK" "$BASE" "$QUOTE" >"$app_env"

if [[ -z "${REHEARSAL:-}" ]]; then
  echo "== Verify the source on Sourcify"
  verify() { (cd contracts && forge verify-contract "$1" "$2" --chain 97 --verifier sourcify --watch) || echo "  not verified yet: $2" >&2; }
  verify "$DESK" src/BlindRFQ.sol:BlindRFQ
  verify "$BASE" src/MockToken.sol:MockToken
  verify "$QUOTE" src/MockToken.sol:MockToken
fi

echo "== Play one full sale"
node web/scripts/sale.ts
left="$(cast balance "$account" --rpc-url "$RPC_URL")"
echo "Spent $(cast from-wei "$(echo "$balance - $left" | bc)") of $(cast from-wei "$balance") tBNB"

if [[ -z "${REHEARSAL:-}" ]]; then
  echo "== Build the web app with the new addresses"
  (cd web && pnpm build)
  echo "Next: commit web/.env.production and docs/testnet-run.json, then deploy the site."
fi
