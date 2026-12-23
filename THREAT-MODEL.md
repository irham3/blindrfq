# Threat model

Scope: `BlindRFQ.sol` and the web app, on BSC testnet with mock tokens. Nothing is audited.

## What we protect

- Block size, floor, quotes, sale price and winner, from anyone the table in the README does not name.
- Balances and escrows, from being taken or locked by another party.

## Trust assumptions

- Zama's coprocessor computes correctly and its key management service does not decrypt for someone without permission. BlindRFQ cannot check either.
- The relayer can refuse or delay requests. It is needed to encrypt inputs and to decrypt.
- The web page served to you is the code in this repository. A tampered page could read values before encrypting them.

## Threats and what the code does

| Threat | Handling | Where |
|---|---|---|
| A maker quotes more than it holds | The escrow becomes 0, so the quote cannot win | `test_unfundedQuoteCannotWin` |
| A seller offers a block it does not have | Nothing fills and every maker is refunded | `test_sellerWithoutBlockRefundsEveryone` |
| A seller locks makers' funds with a far deadline | The quoting window is at most one day | `test_quotingWindowIsBounded` |
| A seller fishes for prices with an impossible floor | Without a sale the seller can read no price and no maker | `test_reserveNotMetRefundsEveryone` |
| A forged decryption result releases funds | The key management signatures are checked | `test_forgedWithdrawalCleartextReverts` |
| A withdrawal is finalized twice | Marked done before the transfer | `test_withdrawalFinalizesOnce` |
| A token takes a fee on transfer | The deposit is refused | `test_feeOnTransferTokenRefused` |
| 64-bit balances wrap | Deposits are capped per token | `test_depositCannotPushHoldingsPastUint64` |
| Someone opens a request with other tokens to mislead a maker | The web app lists only its own pair | `web/src/components/RequestCard.tsx` |

## Not handled

- The optional test buyers keep their throwaway keys in the browser's local storage. They are for test tokens only.
- Metadata: who trades with whom, when, and every deposit and withdrawal amount are public.
- Direction: the token pair is public, so everyone can see which token the seller wants to sell.
- A request cannot be cancelled before its deadline.
- Anyone can open cheap requests. The app pages through them, but it does not filter spam.
- A token that can freeze or block accounts could stop a withdrawal.
- The withdrawal recovery list reads every withdrawal one by one, which would not scale to a busy desk.
