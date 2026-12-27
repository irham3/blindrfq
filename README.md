<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-on-dark.svg">
    <img src="docs/brand/logo.svg" alt="BlindRFQ" width="300">
  </picture>
</p>

<p align="center">Sell a token block without showing the price. Sealed bids on BNB Chain, compared by a contract that never reads them.</p>

<p align="center">
  <a href="https://github.com/irham3/blindrfq/actions/workflows/ci.yml"><img src="https://github.com/irham3/blindrfq/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-informational" alt="MIT license"></a>
</p>

![The BlindRFQ page. Two steel cabinets of bid boxes: the seller's has one open door showing the best bid, and BNB Chain's has four closed doors with codes](docs/screenshot-desktop.png)

## Use it

Open **https://blindrfq.pages.dev**. There is nothing to install. The [film](https://youtu.be/nhd61rzBrPc) shows a sale in 2 minutes 14 seconds.

- **Without a wallet:** under "Try an example", choose "I'm bidding", set a total and press "Seal my bid". Your browser encrypts it with Zama, which takes 20 to 30 seconds, and you see the code a contract would store. Nothing is sent to the contract.
- **See the lots:** open [blindrfq.pages.dev/app](https://blindrfq.pages.dev/app). It lists every lot on BSC testnet, with the codes that everyone except the seller and the buyers sees. No wallet needed.
- **With a wallet:** press "Sell a block" or "Bid on a block". The app names each step: the wallet, test BNB, test tokens, then your lot or bid. No second wallet is needed, because the app can create two test buyers.

Fees need about 0.001 test BNB. [BNB Chain's Telegram bot](https://t.me/bnbchain_official_bot) gives it for free. The [docs](https://blindrfq.pages.dev/docs) cover every step and compare the other sources.

Everything runs on BSC testnet with free test tokens. The [contract source is verified](#addresses), and one [full sale](docs/testnet-run.json) can be checked transaction by transaction.

## The problem

A token block is one large sale, such as 500 BNB at once. Asking for a price on it tells people you are about to sell. On a public chain the size, every bid and the final price are visible too, so others can trade ahead of you.

With BlindRFQ the seller invites up to four buyers. The block size, the lowest price, the bids and the winner stay encrypted with [Zama](https://www.zama.org) FHE. The contract picks the highest bid and settles on encrypted balances. In the contract, a buyer is a "maker" and a bid is a "quote".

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

## What an observer sees

| On the chain | A public OTC contract | BlindRFQ |
|---|---|---|
| Who sells, who is invited, the pair, the deadline | Visible | Visible |
| Block size | Visible | Sealed |
| Seller's floor | Visible | Sealed |
| Each quote | Visible | Sealed |
| Sale price and winner | Visible | Sealed |
| Deposits and withdrawals | Visible | Visible |

## Architecture

```mermaid
flowchart LR
    B["Web app (browser)"] -- encrypts values --> R["Zama relayer"]
    B -- transactions --> C["BlindRFQ contract on BSC testnet"]
    C -- encrypted operations --> F["Zama FHEVM coprocessor"]
    B -- asks to decrypt, signed by the wallet --> R
    R --> K["Zama key management service"]
    K -- signed result for withdrawals --> C
```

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
| Contract logic and encrypted settlement | Real code, tested against Zama's Foundry mock and run on BSC testnet with Zama's own contracts |
| Browser encryption | Real: the Zama SDK encrypts through the BSC testnet relayer |
| Example on the first screen | Replays the bids of lot 1, a real testnet sale. "Seal my bid" really encrypts, and the result is worked out in the browser |
| Tokens | Mock test tokens |
| BSC testnet deployment | Live since 26 December 2026. One full sale ran from deposit to payout, see [Addresses](#addresses) |

## Compute cost

Zama limits how much encrypted work one transaction may do. `test_fullRequestStaysInsideZamaComputeCaps` measures each step on Zama's test stack. The caps are the ones set on BSC testnet, read on 23 December 2026.

| Step | Total units | Share of the 20M cap | Longest chain | Share of the 5M cap |
|---|---|---|---|---|
| Open a request | 366,096 | 1.8% | 366,000 | 7.3% |
| Send a quote | 628,064 | 3.1% | 411,000 | 8.2% |
| Settle with four quotes | 3,106,224 | 15.5% | 554,032 | 11.1% |

## Related work

Zama runs a [Confidential RFQ](https://www.zama.org/post/announcing-zama-confidential-rfq-private-beta) on Ethereum in private beta, with whitelisted makers. BlindRFQ is a seller-run desk on BNB Chain: the seller picks the makers for each request and sets an encrypted floor. Zama's design also hides which way the trade goes. This one does not, because the token pair is public.

## Path to mainnet

1. An independent audit of `BlindRFQ.sol`.
2. A pilot with real sellers and makers on testnet. Nobody outside the project has used it yet.
3. Confidential ERC-7984 tokens in place of the desk's own balances, so deposits stop showing amounts.
4. An event index for the withdrawal list, which now reads every withdrawal.
5. Mainnet deployment. The Zama library already lists its BNB Smart Chain mainnet addresses and the contract picks them by chain ID, but the app and scripts are testnet only and nothing has been tried on mainnet.

For hackathon judges: [each requirement and where it is met](docs/submission.md).

## Addresses

BSC testnet, chain ID 97. The source is verified on Sourcify.

| Contract | Address | Source |
|---|---|---|
| BlindRFQ | [`0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B`](https://testnet.bscscan.com/address/0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B) | [Verified](https://repo.sourcify.dev/97/0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B) |
| tBNBx test token | [`0x43aa4436E44787440D016e1ba70c0FA39098a32b`](https://testnet.bscscan.com/address/0x43aa4436E44787440D016e1ba70c0FA39098a32b) | [Verified](https://repo.sourcify.dev/97/0x43aa4436E44787440D016e1ba70c0FA39098a32b) |
| tUSD test token | [`0x1e61210b6bD3FaA575b5D92b3d27f6F4e8a4c214`](https://testnet.bscscan.com/address/0x1e61210b6bD3FaA575b5D92b3d27f6F4e8a4c214) | [Verified](https://repo.sourcify.dev/97/0x1e61210b6bD3FaA575b5D92b3d27f6F4e8a4c214) |

One full sale on 26 December 2026, played by `web/scripts/sale.ts` with five test keys and Zama's relayer and key service:

| Step | Transaction | Gas |
|---|---|---|
| Open the request | [`0x0e0f77…f4a8e6`](https://testnet.bscscan.com/tx/0x0e0f7780e54f41bd5b082ff4d3d8bb6cd7352aa7aa554d5ea3f7fdd011f4a8e6) | 1,015,185 |
| Send a quote (one of four) | [`0xe169df…4ed02b`](https://testnet.bscscan.com/tx/0xe169df2b306d8fff0af933894ac043e7552435a16950b445a820c011204ed02b) | 621,462 |
| Settle | [`0xe4e2e1…163004`](https://testnet.bscscan.com/tx/0xe4e2e1fe2123c13bbe3998411cbabb38ca0759929f7c46b7e7c4af40e4163004) | 2,040,423 |
| Request a withdrawal | [`0xbec26e…bade2c`](https://testnet.bscscan.com/tx/0xbec26e6b140c744253dbd1a617abd52dec4c295be89bf4cebe89cf49c2bade2c) | 349,566 |
| Pay out the withdrawal | [`0xaa25c5…720b16`](https://testnet.bscscan.com/tx/0xaa25c58d5ecd4afc8f2a7f89b4e75f097a74bf1b2fdb8726153b7d7539720b16) | 442,218 |

The seller then decrypted the price and the winner, each maker decrypted only its own result, and a losing maker who asked for the price was refused. A maker who sent a copy of another maker's sealed quote was refused before the transaction was sent. All 27 transactions are in [`docs/testnet-run.json`](docs/testnet-run.json).

## Contributing

You only need this to change the code. It takes Foundry, Node 22+ and pnpm.

```sh
git clone --recurse-submodules https://github.com/irham3/blindrfq.git && cd blindrfq
(cd contracts && forge soldeer install && forge test)
(cd web && pnpm install && cp .env.example .env && pnpm dev)
```

To run one whole sale on a local chain, from deposit to withdrawal, with each party reading only its own result:

```sh
scripts/local-flow.sh
```

It uses Zama's cleartext test stack, so it checks the contract's logic and access rules. It does not check the encryption or Zama's compute limits.

To deploy to BSC testnet, copy `.env.example` to `.env`, add a throwaway testnet key holding about 0.0025 tBNB, then run:

```sh
scripts/deploy-testnet.sh
```

It deploys the contracts, verifies the source on Sourcify, writes the addresses to `web/.env.production`, plays one full sale with four makers and saves the transaction hashes to `docs/testnet-run.json`. Add `--rehearse` to run the same steps on a local fork of BSC testnet with a throwaway key. A rehearsal uses Zama's real relayer, input checks and compute limits. It cannot decrypt, because Zama's key service does not know the fork.

### Layout

- `contracts/` Foundry project: `BlindRFQ.sol`, mock token, tests (model-based fuzz, failure paths).
- `web/` Vite and React site: the front page, the app at `/app` using the Zama SDK, and the docs.

## Security

See [SECURITY.md](SECURITY.md) and [THREAT-MODEL.md](THREAT-MODEL.md).

## License

[MIT](LICENSE). The BNB Chain and Zama logos belong to their owners, who do not endorse this project. [Logo sources](web/public/brand/partners/SOURCES.md), [picture sources](web/src/assets/box/SOURCES.md)
