// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IERC20Minimal {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/// @title BlindRFQ
/// @notice Sealed request-for-quote desk for OTC block trades on BNB Smart Chain.
///         A taker offers a block of a base token to a short list of market makers. The block size, the
///         taker's reserve price, every maker's quote and the winner stay encrypted with Zama FHE.
///         The contract picks the best quote and settles on encrypted balances, so the chain never learns
///         who won or at what price. Only the parties can decrypt what concerns them.
/// @dev Public on chain: token addresses, the maker list, the deadline, deposits and withdrawals.
///      Encrypted: balances held here, block size, reserve, quotes, best quote, winner and fill flag.
contract BlindRFQ is ZamaMultiChainConfig {
    uint8 public constant MAX_MAKERS = 4;
    uint256 public constant MAX_WINDOW = 1 days;

    struct Request {
        address taker;
        address baseToken;
        address quoteToken;
        uint64 deadline;
        bool settled;
        address[] makers;
        euint64 size; // base units escrowed from the taker (0 when the taker lacked the balance)
        euint64 reserve; // lowest total quote the taker accepts
        euint64 best; // best total quote so far
        euint8 bestIndex; // index into makers of the best quote, 0 until the first quote
        ebool filled; // set at settlement
    }

    struct RequestParams {
        address baseToken;
        address quoteToken;
        uint64 deadline;
        address[] makers;
    }

    struct Withdrawal {
        address account;
        address token;
        uint64 amount;
        ebool approved;
        bool done;
    }

    mapping(address account => mapping(address token => euint64)) private _balances;
    mapping(uint256 requestId => Request) private _requests;
    mapping(uint256 requestId => mapping(address maker => euint64)) private _quotes;
    mapping(uint256 requestId => mapping(address maker => bool)) public hasQuoted;
    mapping(uint256 requestId => mapping(address maker => ebool)) private _won;
    mapping(uint256 withdrawalId => Withdrawal) private _withdrawals;
    /// @notice Tokens credited to encrypted balances and not yet paid out, per token.
    mapping(address token => uint256) public totalCredited;

    uint256 public requestCount;
    uint256 public withdrawalCount;

    event Deposited(address indexed account, address indexed token, uint64 amount);
    event RequestCreated(
        uint256 indexed requestId,
        address indexed taker,
        address baseToken,
        address quoteToken,
        uint64 deadline,
        address[] makers
    );
    event QuoteSubmitted(uint256 indexed requestId, address indexed maker);
    event RequestSettled(uint256 indexed requestId);
    event WithdrawalRequested(
        uint256 indexed withdrawalId, address indexed account, address indexed token, uint64 amount
    );
    event WithdrawalFinalized(uint256 indexed withdrawalId, bool approved);

    error ZeroAmount();
    error TransferFailed();
    error BadMakerCount();
    error DuplicateMaker();
    error SameToken();
    error DeadlineInPast();
    error DeadlineTooFar();
    error UnknownRequest();
    error NotInvited();
    error AlreadyQuoted();
    error QuotingClosed();
    error QuotingOpen();
    error AlreadySettled();
    error UnknownWithdrawal();
    error WithdrawalDone();
    error UnsupportedToken();
    error DepositCapExceeded();

    // ----------------------------------------------------------------- balances

    /// @notice Move public tokens into the desk. The amount is public; everything after it is not.
    /// @dev Encrypted balances are 64-bit and wrap on overflow, so the desk never credits more than
    ///      `type(uint64).max` of a token: the sum of all balances and escrows then always fits.
    ///      The cap counts credited tokens, not the raw token balance, so a direct transfer to the
    ///      desk cannot block deposits. Tokens that deliver less than `amount` are refused.
    ///      Built for 6-decimal tokens; an 18-decimal token would cap near 18 whole units.
    function deposit(address token, uint64 amount) external {
        if (amount == 0) revert ZeroAmount();
        uint256 credited = totalCredited[token] + amount;
        if (credited > type(uint64).max) revert DepositCapExceeded();
        totalCredited[token] = credited;
        emit Deposited(msg.sender, token, amount);
        IERC20Minimal erc20 = IERC20Minimal(token);
        uint256 held = erc20.balanceOf(address(this));
        if (!erc20.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        uint256 heldAfter = erc20.balanceOf(address(this));
        if (heldAfter - held != amount) revert UnsupportedToken();
        _credit(msg.sender, token, FHE.asEuint64(amount));
    }

    /// @notice Encrypted balance handle. Only `account` (and this contract) may decrypt it.
    function balanceOf(address account, address token) external view returns (euint64) {
        return _balances[account][token];
    }

    // ----------------------------------------------------------------- requests

    /// @notice Offer an encrypted block of `params.baseToken` to up to four makers for `params.quoteToken`.
    /// @dev If the taker's balance is below the size, the escrowed size becomes 0 and makers see 0,
    ///      so nobody learns the balance and no maker wastes a quote.
    function createRequest(
        RequestParams calldata params,
        externalEuint64 encryptedSize,
        externalEuint64 encryptedReserve,
        bytes calldata inputProof
    ) external returns (uint256 requestId) {
        _validate(params);
        requestId = ++requestCount;
        Request storage r = _requests[requestId];
        r.taker = msg.sender;
        r.baseToken = params.baseToken;
        r.quoteToken = params.quoteToken;
        r.deadline = params.deadline;
        r.makers = params.makers;
        emit RequestCreated(requestId, msg.sender, params.baseToken, params.quoteToken, params.deadline, params.makers);
        _openEncryptedState(r, encryptedSize, encryptedReserve, inputProof);
    }

    /// @notice Submit an encrypted all-in quote (total `quoteToken` paid for the whole block).
    /// @dev The quote is escrowed from the maker's balance; an unfunded quote counts as 0 and cannot win.
    function submitQuote(uint256 requestId, externalEuint64 encryptedTotal, bytes calldata inputProof) external {
        Request storage r = _requests[requestId];
        if (r.taker == address(0)) revert UnknownRequest();
        // Deadlines are minutes long; a few seconds of validator skew does not matter here.
        // forge-lint: disable-next-line(block-timestamp)
        if (block.timestamp >= r.deadline) revert QuotingClosed();
        if (hasQuoted[requestId][msg.sender]) revert AlreadyQuoted();
        uint8 index = _makerIndex(r, msg.sender);
        hasQuoted[requestId][msg.sender] = true;
        emit QuoteSubmitted(requestId, msg.sender);

        euint64 quote = _debitUpTo(msg.sender, r.quoteToken, FHE.fromExternal(encryptedTotal, inputProof));
        _quotes[requestId][msg.sender] = quote;
        FHE.allowThis(quote);
        FHE.allow(quote, msg.sender);

        ebool better = FHE.gt(quote, r.best);
        r.best = FHE.select(better, quote, r.best);
        r.bestIndex = FHE.select(better, FHE.asEuint8(index), r.bestIndex);
        FHE.allowThis(r.best);
        FHE.allowThis(r.bestIndex);
    }

    /// @notice Settle after the deadline. Anyone may call it. All transfers happen on encrypted balances:
    ///         the winner gets the block, the taker gets the best quote, losers get their escrow back.
    ///         With no quote at or above the reserve, everything is refunded.
    function settle(uint256 requestId) external {
        Request storage r = _requests[requestId];
        if (r.taker == address(0)) revert UnknownRequest();
        // forge-lint: disable-next-line(block-timestamp)
        if (block.timestamp < r.deadline) revert QuotingOpen();
        if (r.settled) revert AlreadySettled();
        r.settled = true;
        emit RequestSettled(requestId);

        euint64 zero = FHE.asEuint64(0);
        ebool filled = FHE.and(FHE.and(FHE.gt(r.best, zero), FHE.ge(r.best, r.reserve)), FHE.gt(r.size, zero));
        r.filled = filled;
        FHE.allowThis(filled);
        FHE.allow(filled, r.taker);
        // Quotes below the floor stay private: without a sale the seller learns no price and no maker.
        r.best = FHE.select(filled, r.best, zero);
        r.bestIndex = FHE.select(filled, r.bestIndex, FHE.asEuint8(0));
        FHE.allowThis(r.best);
        FHE.allowThis(r.bestIndex);
        FHE.allow(r.best, r.taker);
        FHE.allow(r.bestIndex, r.taker);

        _credit(r.taker, r.quoteToken, FHE.select(filled, r.best, zero));
        _credit(r.taker, r.baseToken, FHE.select(filled, zero, r.size));

        uint256 makerCount = r.makers.length;
        for (uint256 i; i < makerCount; ++i) {
            address maker = r.makers[i];
            if (!hasQuoted[requestId][maker]) continue;
            // forge-lint: disable-next-line(unsafe-typecast)
            ebool won = FHE.and(filled, FHE.eq(r.bestIndex, uint8(i)));
            _won[requestId][maker] = won;
            FHE.allowThis(won);
            FHE.allow(won, maker);
            _credit(maker, r.baseToken, FHE.select(won, r.size, zero));
            _credit(maker, r.quoteToken, FHE.select(won, zero, _quotes[requestId][maker]));
        }
    }

    // ----------------------------------------------------------------- withdrawals

    /// @notice Step 1 of a withdrawal: reserve `amount` if the encrypted balance covers it. The approval
    ///         flag is made publicly decryptable so anyone can fetch the KMS proof for step 2.
    function requestWithdrawal(address token, uint64 amount) external returns (uint256 withdrawalId) {
        if (amount == 0) revert ZeroAmount();
        withdrawalId = ++withdrawalCount;
        emit WithdrawalRequested(withdrawalId, msg.sender, token, amount);

        euint64 requested = FHE.asEuint64(amount);
        euint64 balance = _balances[msg.sender][token];
        ebool approved = FHE.le(requested, balance);
        _setBalance(msg.sender, token, FHE.sub(balance, FHE.select(approved, requested, FHE.asEuint64(0))));
        FHE.allowThis(approved);
        FHE.makePubliclyDecryptable(approved);
        _withdrawals[withdrawalId] =
            Withdrawal({account: msg.sender, token: token, amount: amount, approved: approved, done: false});
    }

    /// @notice Step 2: submit the KMS-signed cleartext of the approval flag. Pays out only if approved.
    function finalizeWithdrawal(
        uint256 withdrawalId,
        bytes calldata abiEncodedCleartexts,
        bytes calldata decryptionProof
    ) external {
        Withdrawal storage w = _withdrawals[withdrawalId];
        if (w.account == address(0)) revert UnknownWithdrawal();
        if (w.done) revert WithdrawalDone();
        w.done = true;

        bool approved = abi.decode(abiEncodedCleartexts, (bool));
        emit WithdrawalFinalized(withdrawalId, approved);

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = FHE.toBytes32(w.approved);
        FHE.checkSignatures(handles, abiEncodedCleartexts, decryptionProof); // reverts, and drops the event, on a forged cleartext

        if (!approved) return;
        totalCredited[w.token] -= w.amount;
        if (!IERC20Minimal(w.token).transfer(w.account, w.amount)) revert TransferFailed();
    }

    // ----------------------------------------------------------------- views

    function getRequest(uint256 requestId)
        external
        view
        returns (
            address taker,
            address baseToken,
            address quoteToken,
            uint64 deadline,
            bool settled,
            address[] memory makers
        )
    {
        Request storage r = _requests[requestId];
        return (r.taker, r.baseToken, r.quoteToken, r.deadline, r.settled, r.makers);
    }

    /// @notice Encrypted handles of a request. Who can decrypt each one is set by the ACL, not by this view.
    function getRequestHandles(uint256 requestId)
        external
        view
        returns (euint64 size, euint64 reserve, euint64 best, euint8 bestIndex, ebool filled)
    {
        Request storage r = _requests[requestId];
        return (r.size, r.reserve, r.best, r.bestIndex, r.filled);
    }

    function quoteOf(uint256 requestId, address maker) external view returns (euint64) {
        return _quotes[requestId][maker];
    }

    function wonBy(uint256 requestId, address maker) external view returns (ebool) {
        return _won[requestId][maker];
    }

    function getWithdrawal(uint256 withdrawalId)
        external
        view
        returns (address account, address token, uint64 amount, ebool approved, bool done)
    {
        Withdrawal storage w = _withdrawals[withdrawalId];
        return (w.account, w.token, w.amount, w.approved, w.done);
    }

    // ----------------------------------------------------------------- internals

    function _validate(RequestParams calldata params) private view {
        if (params.baseToken == params.quoteToken) revert SameToken();
        // forge-lint: disable-next-line(block-timestamp)
        if (params.deadline <= block.timestamp) revert DeadlineInPast();
        // A quote stays escrowed until settlement, so a far deadline would lock a maker's funds.
        // forge-lint: disable-next-line(block-timestamp)
        if (params.deadline > block.timestamp + MAX_WINDOW) revert DeadlineTooFar();
        uint256 makerCount = params.makers.length;
        if (makerCount == 0 || makerCount > MAX_MAKERS) revert BadMakerCount();
        bool duplicate = false;
        for (uint256 i; i < makerCount; ++i) {
            for (uint256 j = i + 1; j < makerCount; ++j) {
                duplicate = duplicate || params.makers[i] == params.makers[j];
            }
        }
        if (duplicate) revert DuplicateMaker();
    }

    /// @dev Escrows the encrypted size from the taker and grants read access: size to the taker and every
    ///      invited maker (they must see it to price it), reserve to the taker only.
    function _openEncryptedState(
        Request storage r,
        externalEuint64 encryptedSize,
        externalEuint64 encryptedReserve,
        bytes calldata inputProof
    ) private {
        euint64 size = _debitUpTo(msg.sender, r.baseToken, FHE.fromExternal(encryptedSize, inputProof));
        euint64 reserve = FHE.fromExternal(encryptedReserve, inputProof);
        r.size = size;
        r.reserve = reserve;
        r.best = FHE.asEuint64(0);
        r.bestIndex = FHE.asEuint8(0);

        FHE.allowThis(size);
        FHE.allow(size, msg.sender);
        uint256 makerCount = r.makers.length;
        for (uint256 i; i < makerCount; ++i) {
            FHE.allow(size, r.makers[i]);
        }
        FHE.allowThis(reserve);
        FHE.allow(reserve, msg.sender);
        FHE.allowThis(r.best);
        FHE.allowThis(r.bestIndex);
    }

    function _makerIndex(Request storage r, address maker) private view returns (uint8) {
        uint256 makerCount = r.makers.length;
        for (uint256 i; i < makerCount; ++i) {
            // forge-lint: disable-next-line(unsafe-typecast)
            if (r.makers[i] == maker) return uint8(i);
        }
        revert NotInvited();
    }

    /// @dev Debits `amount` if the balance covers it, otherwise debits 0. Returns what was debited.
    function _debitUpTo(address account, address token, euint64 amount) private returns (euint64 debited) {
        euint64 balance = _balances[account][token];
        debited = FHE.select(FHE.le(amount, balance), amount, FHE.asEuint64(0));
        _setBalance(account, token, FHE.sub(balance, debited));
    }

    function _credit(address account, address token, euint64 amount) private {
        _setBalance(account, token, FHE.add(_balances[account][token], amount));
    }

    function _setBalance(address account, address token, euint64 value) private {
        _balances[account][token] = value;
        FHE.allowThis(value);
        FHE.allow(value, account);
    }
}
