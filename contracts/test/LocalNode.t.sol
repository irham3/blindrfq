// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";

/// @notice Puts the cleartext FHE stack on a local anvil node. Skipped unless ANVIL_RPC_URL is set, so a
///         plain `forge test` needs no node. Used by `scripts/local-flow.sh`.
contract LocalNodeTest is TestFhevm {
    function test_stackIsOnTheNode() public {
        vm.skip(bytes(vm.envOr("ANVIL_RPC_URL", string(""))).length == 0);
        fhevm.createSelectFork(getFhevmChain("anvil"));
        assertEq(block.chainid, 31_337);
    }
}
