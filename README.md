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

| | |
|---|---|
| Live page | https://blindrfq.vercel.app |
| Demo video | Made, not uploaded yet |
| BSC testnet contracts | Not deployed yet |
| For judges | [Requirements and where each is met](docs/submission.md), [threat model](THREAT-MODEL.md) |

<table align="center">
  <tr>
    <td align="center">Built on<br><br>
      <a href="https://www.bnbchain.org"><picture><source media="(prefers-color-scheme: dark)" srcset="web/public/brand/partners/bnb-chain-logo.svg"><img src="web/public/brand/partners/bnb-chain-logo-black.svg" alt="BNB Chain" height="28"></picture></a></td>
    <td align="center">Uses<br><br>
      <a href="https://www.zama.org"><picture><source media="(prefers-color-scheme: dark)" srcset="web/public/brand/partners/zama-logo-white.svg"><img src="web/public/brand/partners/zama-logo-black.svg" alt="Zama" height="24"></picture></a> (FHE)</td>
  </tr>
</table>

## The problem

A token block is one large sale, such as 500 BNB at once. Asking for a price on it tells people you are about to sell it. On a public chain the size, every quote and the fill are visible too, so others can trade ahead of you. Here the seller invites up to four buyers (makers, in the contract), and the block size, the floor, the quotes and the winner stay encrypted with Zama FHE. The contract picks the highest quote and settles on encrypted balances.

![The BlindRFQ page: four locked bid boxes, the seller's locked minimum and a balance that stands for the contract](docs/screenshot-desktop.png)

## Try it

Open https://blindrfq.vercel.app. Set a bid as buyer B, lock it in and pick the winner. Then switch between outsiders, the seller and buyer B to see what each can read. It needs no wallet, and that example runs only in your browser.

Once the contracts are on testnet, one wallet is enough to try the desk: "Create test buyers" makes two throwaway buyers in your browser, and they send their own sealed bids.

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
| Contract logic and encrypted settlement | Real code, tested against Zama's Foundry mock and on a fork of BSC testnet with Zama's own contracts |
| Browser encryption | Real: the Zama SDK encrypts through the BSC testnet relayer |
| Example request on the web page | Simulated in the browser with made-up figures |
| Tokens | Mock test tokens |
| BSC testnet deployment | Not done yet, so the desk itself cannot be used |
| Security audit | None |

## Compute cost

Zama limits how much encrypted work one transaction may do. `test_fullRequestStaysInsideZamaComputeCaps` measures each step on Zama's test stack. The caps are the ones set on BSC testnet, read on 23 December 2026.

| Step | Total units | Share of the 20M cap | Longest chain | Share of the 5M cap |
|---|---|---|---|---|
| Open a request | 366,096 | 1.8% | 366,000 | 7.3% |
| Send a quote | 628,064 | 3.1% | 411,000 | 8.2% |
| Settle with four quotes | 3,106,224 | 15.5% | 554,032 | 11.1% |

## Related work

Zama runs a [Confidential RFQ](https://www.zama.org/post/announcing-zama-confidential-rfq-private-beta) on Ethereum in private beta, with whitelisted makers. BlindRFQ is a seller-run desk on BNB Chain: the seller picks the makers for each request and sets an encrypted floor. Zama's design also hides which way the trade goes. This one does not, because the token pair is public.

## Run it

Needs Foundry, Node 22+ and pnpm.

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

## Path to mainnet

1. An independent audit of `BlindRFQ.sol`.
2. A pilot with real sellers and makers on testnet. Nobody outside the project has used it yet.
3. Confidential ERC-7984 tokens in place of the desk's own balances, so deposits stop showing amounts.
4. An event index for the withdrawal list, which now reads every withdrawal.
5. Mainnet deployment. The Zama library already lists its BNB Smart Chain mainnet addresses and the contract picks them by chain ID, but the app and scripts are testnet only and nothing has been tried on mainnet.

## Layout

- `contracts/` Foundry project: `BlindRFQ.sol`, mock token, tests (model-based fuzz, failure paths).
- `web/` Vite and React app using the Zama SDK.

## Addresses

No contracts are deployed yet.

No transaction hashes yet for the same reason.

## Security

See [SECURITY.md](SECURITY.md) and [THREAT-MODEL.md](THREAT-MODEL.md). Nothing here is audited.

## License

[MIT](LICENSE). The BNB Chain and Zama logos belong to their owners, who do not endorse this project. [Logo sources](web/public/brand/partners/SOURCES.md)
