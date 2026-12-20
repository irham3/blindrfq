// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {SenyapRFQ} from "../src/SenyapRFQ.sol";
import {MockToken} from "../src/MockToken.sol";

/// @notice Deploys the desk and two faucet test tokens to BNB Smart Chain testnet.
/// Usage:
///   forge script script/Deploy.s.sol --rpc-url bnb_smart_chain_testnet --private-key $DEPLOYER_PRIVATE_KEY --broadcast
contract Deploy is Script {
    function run() external returns (SenyapRFQ desk, MockToken base, MockToken quote) {
        vm.startBroadcast();
        desk = new SenyapRFQ();
        base = new MockToken("Senyap Test BNB", "tBNBx");
        quote = new MockToken("Senyap Test USD", "tUSD");
        vm.stopBroadcast();

        console2.log("SenyapRFQ", address(desk));
        console2.log("tBNBx", address(base));
        console2.log("tUSD", address(quote));
    }
}
