# BlindRFQ

BlindRFQ lets a seller get sealed quotes for a token block on BNB Chain, so nobody but the two sides learns the size, the price or who won.

A seller invites up to four makers. The block size, the seller's floor, every quote and the winner stay encrypted with Zama FHE. The contract picks the best quote and settles on encrypted balances.

Web app: https://blindrfq.vercel.app. The BSC testnet contracts are not deployed yet, so the app only shows a notice.

## Who can read what

| Data | Who can read it |
|---|---|
| Seller, invited makers, token pair, deadline | Everyone |
| Deposit and withdrawal amounts | Everyone |
| Block size | Seller and invited makers |
| Floor | Seller |
| A quote | The maker who sent it |
| Best quote, winning maker, filled or not | Seller, after settlement |
| Whether a maker won | That maker, after settlement |

## Limits

- A withdrawal amount is public. A maker who withdraws the whole block right after settlement hints that they won.
- The seller sells the base token, so direction is not hidden.
- Balances are 64-bit. The desk is built for 6-decimal tokens.
- At most four makers per request. A tie goes to the earlier quote.
- The tokens are mock test tokens. Nothing here is audited.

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
