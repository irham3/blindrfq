// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {ebool, euint8, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {EncryptedInput, LibEncryptedInput} from "@fhevm/forge/LibEncryptedInput.sol";
import {BlindRFQ} from "../src/BlindRFQ.sol";
import {MockToken} from "../src/MockToken.sol";

/// @notice Failure paths, edge cases, and a randomized RFQ checked against a plain model.
///         Token conservation is asserted right after every action, not only at the end.
contract BlindRFQModelTest is TestFhevm {
    using LibEncryptedInput for EncryptedInput;

    BlindRFQ internal desk;
    MockToken internal base;
    MockToken internal quote;

    address internal taker = makeAddr("taker");
    address[4] internal makers;
    string[4] internal makerLabels = ["m0", "m1", "m2", "m3"];

    uint64 internal constant TAKER_BASE = 100_000e6;
    uint64 internal constant MAKER_QUOTE = 500_000e6;

    function setUp() public override {
        super.setUp();
        desk = new BlindRFQ();
        base = new MockToken("Test BNB", "tBNBx");
        quote = new MockToken("Test USD", "tUSD");
        for (uint256 i; i < 4; ++i) {
            makers[i] = makeAddr(makerLabels[i]);
            _fund(makers[i], quote, MAKER_QUOTE);
        }
        _fund(taker, base, TAKER_BASE);
    }

    // ----------------------------------------------------------------- model fuzz

    /// forge-config: default.fuzz.runs = 32
    function testFuzz_matchesModel(uint64 size, uint64 reserve, uint64[4] memory quotes, uint8 makerCount) public {
        makerCount = uint8(bound(makerCount, 1, 4));
        size = uint64(bound(size, 0, TAKER_BASE * 2)); // up to twice the balance: covers the unfunded case
        reserve = uint64(bound(reserve, 1, MAKER_QUOTE));
        for (uint256 i; i < 4; ++i) {
            quotes[i] = uint64(bound(quotes[i], 0, MAKER_QUOTE * 2)); // some quotes exceed the balance
        }

        uint256 id = _request(size, reserve, makerCount);
        _assertConservation(id, makerCount, false);

        for (uint256 i; i < makerCount; ++i) {
            _quote(id, i, quotes[i]);
            _assertConservation(id, makerCount, false);
        }

        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);
        _assertConservation(id, makerCount, true);

        // Plain model of the same rules.
        uint64 escrowedSize = size <= TAKER_BASE ? size : 0;
        uint64 best;
        uint256 winner;
        for (uint256 i; i < makerCount; ++i) {
            uint64 escrowed = quotes[i] <= MAKER_QUOTE ? quotes[i] : 0;
            if (escrowed > best) {
                best = escrowed;
                winner = i;
            }
        }
        bool filled = best > 0 && best >= reserve && escrowedSize > 0;

        (,,,, ebool filledHandle) = desk.getRequestHandles(id);
        assertEq(decrypt(filledHandle, address(desk), "taker"), filled, "fill flag");
        assertEq(_bal(taker, quote, "taker"), filled ? best : 0, "taker quote");
        assertEq(_bal(taker, base, "taker"), filled ? TAKER_BASE - escrowedSize : TAKER_BASE, "taker base");
        for (uint256 i; i < makerCount; ++i) {
            bool won = filled && i == winner;
            assertEq(_bal(makers[i], base, makerLabels[i]), won ? escrowedSize : 0, "maker base");
            assertEq(_bal(makers[i], quote, makerLabels[i]), won ? MAKER_QUOTE - best : MAKER_QUOTE, "maker quote");
        }
    }

    // ----------------------------------------------------------------- edge cases

    function test_sellerWithoutBlockRefundsEveryone() public {
        uint256 id = _request(TAKER_BASE + 1, 1, 2);
        (euint64 sizeHandle,,,,) = desk.getRequestHandles(id);
        assertEq(decrypt(sizeHandle, address(desk), "m0"), 0, "makers see 0");
        _quote(id, 0, 10_000e6);
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);
        assertEq(_bal(taker, base, "taker"), TAKER_BASE);
        assertEq(_bal(makers[0], quote, "m0"), MAKER_QUOTE);
    }

    function test_tieGoesToFirstQuote() public {
        uint256 id = _request(1_000e6, 1, 2);
        _quote(id, 0, 900e6);
        _quote(id, 1, 900e6);
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);
        assertEq(_bal(makers[0], base, "m0"), 1_000e6);
        assertEq(_bal(makers[1], base, "m1"), 0);
    }

    function test_noQuotesRefundsSeller() public {
        uint256 id = _request(1_000e6, 1, 3);
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);
        assertEq(_bal(taker, base, "taker"), TAKER_BASE);
        assertEq(_bal(taker, quote, "taker"), 0);
    }

    function test_fourMakersSettle() public {
        uint256 id = _request(1_000e6, 1, 4);
        for (uint256 i; i < 4; ++i) {
            _quote(id, i, uint64(100e6 * (i + 1)));
        }
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);
        assertEq(_bal(makers[3], base, "m3"), 1_000e6);
        assertEq(_bal(taker, quote, "taker"), 400e6);
    }

    function test_doubleQuoteReverts() public {
        uint256 id = _request(1_000e6, 1, 2);
        _quote(id, 0, 900e6);
        (externalEuint64 q, bytes memory proof) = encryptUint64(950e6, address(desk), makers[0]);
        vm.prank(makers[0]);
        vm.expectRevert(BlindRFQ.AlreadyQuoted.selector);
        desk.submitQuote(id, q, proof);
    }

    function test_quoteAfterDeadlineReverts() public {
        uint256 id = _request(1_000e6, 1, 2);
        (externalEuint64 q, bytes memory proof) = encryptUint64(900e6, address(desk), makers[0]);
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        vm.prank(makers[0]);
        vm.expectRevert(BlindRFQ.QuotingClosed.selector);
        desk.submitQuote(id, q, proof);
    }

    function test_settleTimingAndOnce() public {
        uint256 id = _request(1_000e6, 1, 2);
        vm.expectRevert(BlindRFQ.QuotingOpen.selector);
        desk.settle(id);
        vm.warp(vm.getBlockTimestamp() + 1 hours);
        desk.settle(id);
        vm.expectRevert(BlindRFQ.AlreadySettled.selector);
        desk.settle(id);
    }

    function test_quotingWindowIsBounded() public {
        address[] memory list = new address[](1);
        list[0] = makers[0];
        (externalEuint64 s, externalEuint64 r, bytes memory proof) = _encryptPair(1e6, 1e6, taker);
        uint64 tooFar = uint64(vm.getBlockTimestamp() + desk.MAX_WINDOW() + 1);
        vm.prank(taker);
        vm.expectRevert(BlindRFQ.DeadlineTooFar.selector);
        desk.createRequest(_params(list, tooFar), s, r, proof);
    }

    function test_createRequestValidation() public {
        address[] memory list = new address[](2);
        list[0] = makers[0];
        list[1] = makers[0];
        (externalEuint64 s, externalEuint64 r, bytes memory proof) = _encryptPair(1e6, 1, taker);
        uint64 deadline = uint64(vm.getBlockTimestamp() + 30 minutes);

        vm.startPrank(taker);
        vm.expectRevert(BlindRFQ.DuplicateMaker.selector);
        desk.createRequest(_params(list, deadline), s, r, proof);

        vm.expectRevert(BlindRFQ.BadMakerCount.selector);
        desk.createRequest(_params(new address[](0), deadline), s, r, proof);

        list[1] = makers[1];
        vm.expectRevert(BlindRFQ.DeadlineInPast.selector);
        desk.createRequest(_params(list, uint64(vm.getBlockTimestamp())), s, r, proof);
        vm.stopPrank();
    }

    function test_withdrawalFinalizesOnce() public {
        vm.prank(taker);
        uint256 wid = desk.requestWithdrawal(address(base), 1e6);
        (,,, ebool flag,) = desk.getWithdrawal(wid);
        (bool ok, bytes memory proof) = decryptPublicWithSignatures(flag);
        desk.finalizeWithdrawal(wid, abi.encode(ok), proof);
        vm.expectRevert(BlindRFQ.WithdrawalDone.selector);
        desk.finalizeWithdrawal(wid, abi.encode(ok), proof);
    }

    // ----------------------------------------------------------------- helpers

    /// @dev Every unit of each token held by the desk is either in a ledger balance or in escrow.
    function _assertConservation(uint256 id, uint256 makerCount, bool settled) internal {
        uint256 baseSum = _bal(taker, base, "taker");
        uint256 quoteSum = _bal(taker, quote, "taker");
        for (uint256 i; i < 4; ++i) {
            baseSum += _bal(makers[i], base, makerLabels[i]);
            quoteSum += _bal(makers[i], quote, makerLabels[i]);
        }
        if (!settled) {
            (euint64 sizeHandle,,,,) = desk.getRequestHandles(id);
            baseSum += decrypt(sizeHandle, address(desk), "taker");
            for (uint256 i; i < makerCount; ++i) {
                if (desk.hasQuoted(id, makers[i])) {
                    quoteSum += decrypt(desk.quoteOf(id, makers[i]), address(desk), makerLabels[i]);
                }
            }
        }
        assertEq(baseSum, base.balanceOf(address(desk)), "base conserved");
        assertEq(quoteSum, quote.balanceOf(address(desk)), "quote conserved");
    }

    function _fund(address account, MockToken token, uint64 amount) internal {
        vm.startPrank(account);
        token.faucet(amount);
        token.approve(address(desk), amount);
        desk.deposit(address(token), amount);
        vm.stopPrank();
    }

    function _request(uint64 size, uint64 reserve, uint256 makerCount) internal returns (uint256 id) {
        address[] memory list = new address[](makerCount);
        for (uint256 i; i < makerCount; ++i) {
            list[i] = makers[i];
        }
        (externalEuint64 s, externalEuint64 r, bytes memory proof) = _encryptPair(size, reserve, taker);
        vm.prank(taker);
        id = desk.createRequest(_params(list, uint64(vm.getBlockTimestamp() + 30 minutes)), s, r, proof);
    }

    function _params(address[] memory list, uint64 deadline) internal view returns (BlindRFQ.RequestParams memory) {
        return BlindRFQ.RequestParams({
            baseToken: address(base), quoteToken: address(quote), deadline: deadline, makers: list
        });
    }

    function _quote(uint256 id, uint256 makerIndex, uint64 total) internal {
        (externalEuint64 q, bytes memory proof) = encryptUint64(total, address(desk), makers[makerIndex]);
        vm.prank(makers[makerIndex]);
        desk.submitQuote(id, q, proof);
    }

    function _bal(address account, MockToken token, string memory label) internal returns (uint64) {
        euint64 handle = desk.balanceOf(account, address(token));
        if (euint64.unwrap(handle) == bytes32(0)) return 0;
        return decrypt(handle, address(desk), label);
    }

    function _encryptPair(uint64 a, uint64 b, address user)
        internal
        returns (externalEuint64 first, externalEuint64 second, bytes memory proof)
    {
        EncryptedInput memory input = encryptValues(tvUint64(a), tvUint64(b), address(desk), user);
        return (input.externalEuint64At(0), input.externalEuint64At(1), input.inputProof());
    }
}
