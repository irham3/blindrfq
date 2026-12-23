// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {ebool, euint8, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {FhevmHCUMeter} from "@fhevm/forge/IFhevm.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {EncryptedInput, LibEncryptedInput} from "@fhevm/forge/LibEncryptedInput.sol";
import {BlindRFQ} from "../src/BlindRFQ.sol";
import {MockToken} from "../src/MockToken.sol";

contract BlindRFQTest is TestFhevm {
    using LibEncryptedInput for EncryptedInput;
    BlindRFQ internal desk;
    MockToken internal base;
    MockToken internal quote;

    address internal taker = makeAddr("taker");
    address internal makerA = makeAddr("makerA");
    address internal makerB = makeAddr("makerB");
    address internal outsider = makeAddr("outsider");

    uint64 internal constant BLOCK = 50_000e6;

    function setUp() public override {
        super.setUp();
        desk = new BlindRFQ();
        base = new MockToken("Test BNB", "tBNBx");
        quote = new MockToken("Test USD", "tUSD");
        _fund(taker, base, 100_000e6);
        _fund(makerA, quote, 1_000_000e6);
        _fund(makerB, quote, 1_000_000e6);
    }

    function test_bestQuoteWinsAndSettlesPrivately() public {
        uint256 id = _createRequest(BLOCK, 30_000e6);
        _quote(id, makerA, 31_000e6);
        _quote(id, makerB, 32_500e6);

        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);

        (,, euint64 best, euint8 bestIndex, ebool filled) = desk.getRequestHandles(id);
        assertTrue(decrypt(filled, address(desk), "taker"));
        assertEq(decrypt(best, address(desk), "taker"), 32_500e6);
        assertEq(decrypt(bestIndex, address(desk), "taker"), 1);

        assertEq(_balance(taker, quote, "taker"), 32_500e6);
        assertEq(_balance(taker, base, "taker"), 50_000e6);
        assertEq(_balance(makerB, base, "makerB"), BLOCK);
        assertEq(_balance(makerB, quote, "makerB"), 1_000_000e6 - 32_500e6);
        assertEq(_balance(makerA, quote, "makerA"), 1_000_000e6); // loser refunded
        assertFalse(decrypt(desk.wonBy(id, makerA), address(desk), "makerA"));
        assertTrue(decrypt(desk.wonBy(id, makerB), address(desk), "makerB"));
    }

    /// Zama caps the encrypted work of one transaction, so a full request must settle well inside the caps.
    function test_fullRequestStaysInsideZamaComputeCaps() public {
        address[] memory makers = new address[](4);
        for (uint256 i; i < 4; ++i) {
            makers[i] = makeAddr(string.concat("maker", vm.toString(i)));
            _fund(makers[i], quote, 1_000_000e6);
        }
        resetHCU();
        uint256 id = _createRequestWith(BLOCK, 30_000e6, makers);
        _assertHalfOfCaps("createRequest");
        for (uint256 i; i < 4; ++i) {
            resetHCU();
            _quote(id, makers[i], uint64(31_000e6 + i * 1e6));
            _assertHalfOfCaps("submitQuote");
        }
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        resetHCU();
        desk.settle(id);
        _assertHalfOfCaps("settle");
    }

    function test_reserveNotMetRefundsEveryone() public {
        uint256 id = _createRequest(BLOCK, 40_000e6);
        _quote(id, makerA, 31_000e6);

        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);

        (,, euint64 best,, ebool filled) = desk.getRequestHandles(id);
        assertEq(decrypt(best, address(desk), "taker"), 0); // a rejected price is never shown
        assertFalse(decrypt(filled, address(desk), "taker"));
        assertEq(_balance(taker, base, "taker"), 100_000e6);
        assertEq(_balance(makerA, quote, "makerA"), 1_000_000e6);
    }

    function test_unfundedQuoteCannotWin() public {
        _fund(outsider, quote, 10e6);
        address[] memory makers = new address[](2);
        makers[0] = makerA;
        makers[1] = outsider;
        uint256 id = _createRequestWith(BLOCK, 1e6, makers);
        _quote(id, makerA, 31_000e6);
        _quote(id, outsider, 99_000e6); // more than it holds: escrows 0

        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);

        assertEq(_balance(makerA, base, "makerA"), BLOCK);
        assertEq(_balance(outsider, quote, "outsider"), 10e6);
    }

    function test_uninvitedMakerReverts() public {
        uint256 id = _createRequest(BLOCK, 1e6);
        (externalEuint64 q, bytes memory proof) = encryptUint64(1e6, address(desk), outsider);
        vm.prank(outsider);
        vm.expectRevert(BlindRFQ.NotInvited.selector);
        desk.submitQuote(id, q, proof);
    }

    function test_withdrawPaysOnlyWhenCovered() public {
        vm.prank(taker);
        uint256 okId = desk.requestWithdrawal(address(base), 60_000e6);
        vm.prank(taker);
        uint256 tooMuchId = desk.requestWithdrawal(address(base), 60_000e6); // only 40k left

        (,,, ebool okFlag,) = desk.getWithdrawal(okId);
        (bool ok, bytes memory okProof) = decryptPublicWithSignatures(okFlag);
        desk.finalizeWithdrawal(okId, abi.encode(ok), okProof);
        assertEq(base.balanceOf(taker), 60_000e6);

        (,,, ebool badFlag,) = desk.getWithdrawal(tooMuchId);
        (bool bad, bytes memory badProof) = decryptPublicWithSignatures(badFlag);
        assertFalse(bad);
        desk.finalizeWithdrawal(tooMuchId, abi.encode(bad), badProof);
        assertEq(base.balanceOf(taker), 60_000e6);
        assertEq(_balance(taker, base, "taker"), 40_000e6);
    }

    function test_forgedWithdrawalCleartextReverts() public {
        vm.prank(taker);
        uint256 id = desk.requestWithdrawal(address(base), 500_000e6); // more than deposited
        (,,, ebool flag,) = desk.getWithdrawal(id);
        (, bytes memory proof) = decryptPublicWithSignatures(flag);
        vm.expectRevert();
        desk.finalizeWithdrawal(id, abi.encode(true), proof);
    }

    // ----------------------------------------------------------------- helpers

    /// 20M a transaction and 5M in one dependent chain, as read from Zama's HCULimit on BSC testnet.
    function _assertHalfOfCaps(string memory step) internal {
        FhevmHCUMeter memory hcu = lastHCU();
        emit log_named_uint(string.concat(step, " total"), hcu.transaction);
        emit log_named_uint(string.concat(step, " chain"), hcu.maxHandle);
        assertLt(hcu.transaction, 10_000_000);
        assertLt(hcu.maxHandle, 2_500_000);
    }

    function _fund(address account, MockToken token, uint64 amount) internal {
        vm.startPrank(account);
        token.faucet(amount);
        token.approve(address(desk), amount);
        desk.deposit(address(token), amount);
        vm.stopPrank();
    }

    function _createRequest(uint64 size, uint64 reserve) internal returns (uint256) {
        address[] memory makers = new address[](2);
        makers[0] = makerA;
        makers[1] = makerB;
        return _createRequestWith(size, reserve, makers);
    }

    function _createRequestWith(uint64 size, uint64 reserve, address[] memory makers) internal returns (uint256 id) {
        (externalEuint64 encSize, externalEuint64 encReserve, bytes memory proof) = _encryptPair(size, reserve, taker);
        vm.prank(taker);
        BlindRFQ.RequestParams memory params = BlindRFQ.RequestParams({
            baseToken: address(base),
            quoteToken: address(quote),
            deadline: uint64(vm.getBlockTimestamp() + 30 minutes),
            makers: makers
        });
        id = desk.createRequest(params, encSize, encReserve, proof);
    }

    function _quote(uint256 id, address maker, uint64 total) internal {
        (externalEuint64 q, bytes memory proof) = encryptUint64(total, address(desk), maker);
        vm.prank(maker);
        desk.submitQuote(id, q, proof);
    }

    function _balance(address account, MockToken token, string memory label) internal returns (uint64) {
        return decrypt(desk.balanceOf(account, address(token)), address(desk), label);
    }

    function _encryptPair(uint64 a, uint64 b, address user)
        internal
        returns (externalEuint64 first, externalEuint64 second, bytes memory proof)
    {
        EncryptedInput memory input = encryptValues(tvUint64(a), tvUint64(b), address(desk), user);
        return (input.externalEuint64At(0), input.externalEuint64At(1), input.inputProof());
    }
}
