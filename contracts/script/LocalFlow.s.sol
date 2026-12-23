// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {console2} from "forge-std/console2.sol";
import {ebool, euint8, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {EncryptedInput, LibEncryptedInput} from "@fhevm/forge/LibEncryptedInput.sol";
import {
    ACL_ADDRESS,
    CLEARTEXT_ARITHMETIC_ADDRESS,
    FHEVM_EXECUTOR_ADDRESS,
    HCU_LIMIT_ADDRESS
} from "@fhevm/forge/_host/_internal/LocalHostAddresses.sol";
import {BlindRFQ} from "../src/BlindRFQ.sol";
import {MockToken} from "../src/MockToken.sol";

/// @notice Runs one sale on a local anvil node, one broadcast transaction per step.
/// @dev Local only: the node runs Zama's cleartext test stack, so this proves the contract's logic and
///      access rules, not the encryption. `scripts/local-flow.sh` starts the node and calls each step,
///      because a quote's proof can only be built once the previous step is mined.
contract LocalFlow is TestFhevm {
    using LibEncryptedInput for EncryptedInput;

    string private constant MNEMONIC = "test test test test test test test test test test test junk";
    uint64 private constant BLOCK = 500e6;
    uint64 private constant FLOOR = 298_000e6;

    error NotALocalNode();
    error UnexpectedResult(string what);

    function setUp() public override {
        super.setUp();
        fhevm.createSelectFork(getFhevmChain("anvil"));
        if (block.chainid != 31_337) revert NotALocalNode();
        // Four contracts of the test stack call cheatcodes when they run inside Foundry.
        vm.allowCheatcodes(ACL_ADDRESS);
        vm.allowCheatcodes(FHEVM_EXECUTOR_ADDRESS);
        vm.allowCheatcodes(HCU_LIMIT_ADDRESS);
        vm.allowCheatcodes(CLEARTEXT_ARITHMETIC_ADDRESS);
    }

    /// @notice Deploy, fund five wallets, open one request and send four sealed quotes.
    function open() external {
        vm.startBroadcast(_key(0));
        BlindRFQ desk = new BlindRFQ();
        MockToken base = new MockToken("BlindRFQ Test BNB", "tBNBx");
        MockToken quote = new MockToken("BlindRFQ Test USD", "tUSD");
        vm.stopBroadcast();

        _fund(desk, base, 0, BLOCK);
        for (uint32 i = 1; i <= 4; ++i) {
            _fund(desk, quote, i, 400_000e6);
        }
        _createRequest(desk, base, quote);
        uint64[4] memory totals = [uint64(296_500e6), 301_200e6, 299_000e6, 297_400e6];
        for (uint32 i = 1; i <= 4; ++i) {
            address maker = vm.addr(_key(i));
            (externalEuint64 total, bytes memory proof) = encryptUint64(totals[i - 1], address(desk), maker);
            vm.broadcast(_key(i));
            desk.submitQuote(1, total, proof);
        }
        console2.log("desk", address(desk));
        console2.log("base", address(base));
        console2.log("quote", address(quote));
    }

    function settle(BlindRFQ desk) external {
        vm.broadcast(_key(5));
        desk.settle(1);
    }

    /// @notice Read the result with each party's own key and check it against the plain-number answer.
    function verify(BlindRFQ desk, address base, address quote) external {
        address at = address(desk);
        (,, euint64 best, euint8 bestIndex, ebool filled) = desk.getRequestHandles(1);
        _check(decrypt(filled, at, _key(0)), "seller sees a sale");
        _check(decrypt(best, at, _key(0)) == 301_200e6, "seller reads the price");
        _check(decrypt(bestIndex, at, _key(0)) == 1, "seller reads the winner");
        _check(decrypt(desk.balanceOf(vm.addr(_key(0)), quote), at, _key(0)) == 301_200e6, "seller is paid");
        for (uint32 i = 1; i <= 4; ++i) {
            address maker = vm.addr(_key(i));
            bool isWinner = i == 2;
            _check(decrypt(desk.wonBy(1, maker), at, _key(i)) == isWinner, "maker reads own result");
            uint64 paid = isWinner ? uint64(301_200e6) : 0;
            _check(decrypt(desk.balanceOf(maker, quote), at, _key(i)) == 400_000e6 - paid, "maker quote balance");
        }
        address winner = vm.addr(_key(2));
        _check(decrypt(desk.balanceOf(winner, base), at, _key(2)) == BLOCK, "winner holds the block");
        console2.log("all balances and results match");
    }

    /// @notice A maker without permission tries to read the sale price. This call must revert.
    function peek(BlindRFQ desk) external {
        (,, euint64 best,,) = desk.getRequestHandles(1);
        decrypt(best, address(desk), _key(1));
    }

    function requestWithdrawal(BlindRFQ desk, address quote) external {
        vm.broadcast(_key(0));
        desk.requestWithdrawal(quote, 300_000e6);
    }

    function finalizeWithdrawal(BlindRFQ desk, MockToken quote) external {
        (,,, ebool approved,) = desk.getWithdrawal(1);
        (bool clear, bytes memory proof) = decryptPublicWithSignatures(approved);
        vm.broadcast(_key(0));
        desk.finalizeWithdrawal(1, abi.encode(clear), proof);
        _check(quote.balanceOf(vm.addr(_key(0))) == 300_000e6, "seller withdrew public tokens");
    }

    function _createRequest(BlindRFQ desk, MockToken base, MockToken quote) private {
        address[] memory makers = new address[](4);
        for (uint32 i = 1; i <= 4; ++i) {
            makers[i - 1] = vm.addr(_key(i));
        }
        BlindRFQ.RequestParams memory params = BlindRFQ.RequestParams({
            baseToken: address(base),
            quoteToken: address(quote),
            deadline: uint64(vm.getBlockTimestamp() + 30 minutes),
            makers: makers
        });
        EncryptedInput memory input = encryptValues(tvUint64(BLOCK), tvUint64(FLOOR), address(desk), vm.addr(_key(0)));
        vm.broadcast(_key(0));
        desk.createRequest(params, input.externalEuint64At(0), input.externalEuint64At(1), input.inputProof());
    }

    function _fund(BlindRFQ desk, MockToken token, uint32 index, uint64 amount) private {
        vm.startBroadcast(_key(index));
        token.faucet(amount);
        token.approve(address(desk), amount);
        desk.deposit(address(token), amount);
        vm.stopBroadcast();
    }

    function _key(uint32 index) private pure returns (uint256) {
        return vm.deriveKey(MNEMONIC, index);
    }

    function _check(bool ok, string memory what) private pure {
        if (!ok) revert UnexpectedResult(what);
    }
}
