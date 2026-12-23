// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {BlindRFQ} from "../src/BlindRFQ.sol";
import {MockToken} from "../src/MockToken.sol";

/// @notice Deploys the desk and two faucet test tokens to BNB Smart Chain testnet.
/// @dev Run it through `scripts/deploy-testnet.sh`, which also verifies the source and plays one full sale.
contract Deploy is Script {
    function run() external returns (BlindRFQ desk, MockToken base, MockToken quote) {
        vm.startBroadcast(vm.envUint("DEPLOYER_PRIVATE_KEY"));
        desk = new BlindRFQ();
        base = new MockToken("BlindRFQ Test BNB", "tBNBx");
        quote = new MockToken("BlindRFQ Test USD", "tUSD");
        vm.stopBroadcast();

        console2.log("BlindRFQ", address(desk));
        console2.log("tBNBx", address(base));
        console2.log("tUSD", address(quote));
    }
}
