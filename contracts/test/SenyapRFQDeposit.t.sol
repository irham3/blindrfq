// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {SenyapRFQ} from "../src/SenyapRFQ.sol";

/// @dev Test-only token: free mint, optional transfer fee.
contract LooseToken {
    mapping(address account => uint256) public balanceOf;
    uint256 public feeBps;

    constructor(uint256 feeBps_) {
        feeBps = feeBps_;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        balanceOf[from] -= amount;
        balanceOf[to] += amount - (amount * feeBps) / 10_000;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract SenyapRFQDepositTest is TestFhevm {
    SenyapRFQ internal desk;
    address internal alice = makeAddr("alice");

    function setUp() public override {
        super.setUp();
        desk = new SenyapRFQ();
    }

    function test_feeOnTransferTokenRefused() public {
        LooseToken token = new LooseToken(100); // 1% fee
        token.mint(alice, 1_000e6);
        vm.prank(alice);
        vm.expectRevert(SenyapRFQ.UnsupportedToken.selector);
        desk.deposit(address(token), 1_000e6);
    }

    function test_depositCannotPushHoldingsPastUint64() public {
        LooseToken token = new LooseToken(0);
        token.mint(alice, uint256(type(uint64).max) + 1);
        vm.startPrank(alice);
        desk.deposit(address(token), type(uint64).max);
        vm.expectRevert(SenyapRFQ.DepositCapExceeded.selector);
        desk.deposit(address(token), 1);
        vm.stopPrank();
    }

    function test_directTransferCannotBlockDeposits() public {
        LooseToken token = new LooseToken(0);
        token.mint(address(desk), uint256(type(uint64).max) + 1); // donation past the cap
        token.mint(alice, 1_000e6);
        vm.prank(alice);
        desk.deposit(address(token), 1_000e6);
        assertEq(desk.totalCredited(address(token)), 1_000e6);
    }
}
