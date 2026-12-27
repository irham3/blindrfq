#!/usr/bin/env bash
# Runs one full sale on a throwaway local anvil node: deposit, request, four sealed quotes, settlement,
# decryption by each party, and a two-step withdrawal. Local test keys only.
set -euo pipefail

PORT="${PORT:-8547}"
export ANVIL_RPC_URL="http://127.0.0.1:${PORT}"
cd "$(dirname "$0")/../contracts"

if cast chain-id --rpc-url "$ANVIL_RPC_URL" >/dev/null 2>&1 || nc -z 127.0.0.1 "$PORT" 2>/dev/null; then
  echo "Port $PORT is in use. Pick another: PORT=8557 scripts/local-flow.sh" >&2
  exit 1
fi

anvil --port "$PORT" --gas-limit 200000000 --silent &
node_pid=$!
trap 'kill "$node_pid"' EXIT
until cast chain-id --rpc-url "$ANVIL_RPC_URL" >/dev/null 2>&1; do sleep 0.2; done

# `forge test` writes Zama's cleartext test stack onto the node; the script runner cannot deploy it itself.
forge test --match-path test/LocalNode.t.sol >/dev/null

# The test stack's compute meter calls Foundry's cheatcode address, which is empty on a real node. A stub that
# returns zeros keeps it running, so compute limits are NOT checked here.
cast rpc --rpc-url "$ANVIL_RPC_URL" anvil_setCode 0x7109709ECfa91a80626fF3989D68f67F5b1DD12D 0x60405ff3 >/dev/null

step() {
  local name="$1" signature="$2"
  shift 2
  echo "== $name"
  forge script script/LocalFlow.s.sol:LocalFlow --sig "$signature" "$@" \
    --rpc-url "$ANVIL_RPC_URL" --broadcast --slow --start-fresh --gas-estimate-multiplier 600
}

opened="$(step "open and quote" "open()")"
echo "$opened" | grep -E "ONCHAIN|desk|base|quote"
address_of() { echo "$opened" | awk -v key="$1" '$1 == key { print $2; exit }'; }
DESK="$(address_of desk)"
BASE="$(address_of base)"
QUOTE="$(address_of quote)"

cast rpc --rpc-url "$ANVIL_RPC_URL" evm_increaseTime 1900 >/dev/null
cast rpc --rpc-url "$ANVIL_RPC_URL" evm_mine >/dev/null

step "settle" "settle(address)" "$DESK" | grep ONCHAIN
step "each party reads its own result" "verify(address,address,address)" "$DESK" "$BASE" "$QUOTE" | grep "match"
refusal="$(step "a losing maker tries to read the price" "peek(address)" "$DESK" 2>&1 || true)"
if ! echo "$refusal" | grep -q "UserNotAuthorizedForDecrypt"; then
  echo "FAIL: the price was not refused for lack of permission" >&2
  exit 1
fi
echo "a losing maker cannot read the price"
step "request withdrawal" "requestWithdrawal(address,address)" "$DESK" "$QUOTE" | grep ONCHAIN
step "finish withdrawal" "finalizeWithdrawal(address,address)" "$DESK" "$QUOTE" | grep ONCHAIN

if [[ -n "${LOGS_OUT:-}" ]]; then
  cast logs --rpc-url "$ANVIL_RPC_URL" --from-block 0 --address "$DESK" --json >"$LOGS_OUT"
fi
echo "Local flow passed on chain $(cast chain-id --rpc-url "$ANVIL_RPC_URL")"
