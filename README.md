<img src="docs/brand/logo.svg#gh-light-mode-only" alt="BlindRFQ" width="240"><img src="docs/brand/logo-on-dark.svg#gh-dark-mode-only" alt="BlindRFQ" width="240">

BlindRFQ lets a seller collect sealed quotes for a token block on BNB Chain.

## The problem

Asking for a price on a large block tells people you are about to sell it. On a public chain the size, every quote and the fill are visible too, so others can trade ahead of you. Here the seller invites up to four makers, and the block size, the floor, the quotes and the winner stay encrypted with Zama FHE. The contract picks the highest quote and settles on encrypted balances.

![The BlindRFQ web app with the example request sealed](docs/screenshot-desktop.png)

## Try it

Open https://blindrfq.vercel.app and switch the example request between "Anyone on chain", "Seller" and "Maker B". It needs no wallet.

## How it works

```mermaid
sequenceDiagram
    participant S as Seller
    participant D as BlindRFQ contract
    participant M as Invited makers
    S->>D: createRequest(sealed size, sealed floor, makers)
    M->>D: submitQuote(sealed total), escrowed as sent
    D->>D: keep the highest quote without decrypting
    Note over D: deadline, at most one day out
    M->>D: settle() (anyone may call)
    D-->>S: price and winner, readable by the seller only
    D-->>M: each maker can read whether they won
```

If no quote reaches the floor, everything goes back and the seller learns neither a price nor a maker.

Withdrawing takes two transactions: the contract checks the amount against your sealed balance, then pays out once Zama's key network proves the result. The app lists a withdrawal that stopped halfway so you can finish it.

## Who can read what

| Data | Who can read it |
|---|---|
| Seller, invited makers, token pair, deadline | Everyone |
| Deposit and withdrawal amounts | Everyone |
| Block size | Seller and invited makers |
| Floor | Seller |
| A quote | The maker who sent it |
| Sale price, winning maker, sold or not | Seller, after settlement |
| Whether a maker won | That maker, after settlement |

## Privacy limits

- A withdrawal amount is public. A maker who withdraws the whole block right after settlement hints that they won.
- A large deposit just before a request hints at its size.
- The seller always sells the base token, so direction is not hidden.
- At most four makers per request. A tie goes to the earlier quote.
- Balances are 64-bit and the desk is built for 6-decimal tokens.

## What is real and what is simulated

| Part | State |
|---|---|
| Contract logic and encrypted settlement | Real code, tested against Zama's Foundry mock |
| Browser encryption | Real: the Zama SDK encrypts through the BSC testnet relayer |
| Example request on the web page | Simulated in the browser with made-up figures |
| Tokens | Mock test tokens |
| BSC testnet deployment | Not done yet, so the desk itself cannot be used |
| Security audit | None |

## Related work

Zama runs a [Confidential RFQ](https://www.zama.org/post/announcing-zama-confidential-rfq-private-beta) on Ethereum in private beta, with whitelisted makers. BlindRFQ is a seller-run desk on BNB Chain: the seller picks the makers for each request and sets an encrypted floor.

## Run it

Needs Foundry, Node 22+ and pnpm.

```sh
git clone --recurse-submodules https://github.com/irham3/blindrfq.git blindrfq && cd blindrfq/contracts
forge soldeer install && forge test
cd ../web && pnpm install && cp .env.example .env && pnpm dev
```

Deploy to BSC testnet with a throwaway wallet funded with test BNB:

```sh
cd contracts
forge script script/Deploy.s.sol --rpc-url bnb_smart_chain_testnet --private-key "$DEPLOYER_PRIVATE_KEY" --broadcast
```

Put the three printed addresses in `web/.env`.

## Layout

- `contracts/` Foundry project: `BlindRFQ.sol`, mock token, tests (model-based fuzz, failure paths).
- `web/` Vite and React app using the Zama SDK.

## Addresses

No contracts are deployed yet.
