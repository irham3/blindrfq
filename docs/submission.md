# Submission: Zama track, BNB Chain Privacy Hackathon

Built on <picture><source media="(prefers-color-scheme: dark)" srcset="../web/public/brand/partners/bnb-chain-logo.svg"><img src="../web/public/brand/partners/bnb-chain-logo-black.svg" alt="BNB Chain" height="20"></picture> and uses <picture><source media="(prefers-color-scheme: dark)" srcset="../web/public/brand/partners/zama-logo-white.svg"><img src="../web/public/brand/partners/zama-logo-black.svg" alt="Zama" height="16"></picture>. The logos belong to their owners, who do not endorse this project.

| Requirement or judging line | Where it is met | State |
|---|---|---|
| Codebase | This repository | Done |
| App website | https://blindrfq.pages.dev explains it, https://blindrfq.pages.dev/app is the app | Done |
| Live web demo | Without a wallet, a visitor can encrypt a bid on the first screen and read every lot at [/app](https://blindrfq.pages.dev/app). [Docs](https://blindrfq.pages.dev/docs) | Done. Trading needs a wallet with a little tBNB |
| BSC testnet deployment | [`0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B`](https://testnet.bscscan.com/address/0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B), source verified on Sourcify. [Addresses and hashes](../README.md#addresses) | Done |
| 3-minute video | https://youtu.be/nhd61rzBrPc | Done, 2:14 |
| X thread or article | https://x.com/irhamtria/status/2137082585570505194 | Done |
| Partner technology | Zama FHE compares the bids and settles in [`BlindRFQ.sol`](../contracts/src/BlindRFQ.sol). Compute cost in the [README](../README.md#compute-cost) | Done |
| Use case | [README: the problem](../README.md#the-problem) | Done |
| Confidentiality design | [README: who can read what](../README.md#who-can-read-what), [threat model](../THREAT-MODEL.md) | Done |
| Functionality | Contract tests in `contracts/test/`, and [one full sale on BSC testnet](testnet-run.json), from deposit to payout. [Settlement](https://testnet.bscscan.com/tx/0xe4e2e1fe2123c13bbe3998411cbabb38ca0759929f7c46b7e7c4af40e4163004) | Done. Settling four quotes uses 15.5% of the compute cap |
| UX | The front page explains the sale without a wallet. In the app, one wallet can play every side with test buyers | Done. On 27 December 2026 the production build ran on BSC testnet with a test signer in place of MetaMask: a sale with three bids ([opened](https://testnet.bscscan.com/tx/0xbe54fdf95c0ce7da54d5021dcd8410701e63deba377574621a9a1bdfbfb8a74e), [settled](https://testnet.bscscan.com/tx/0x8d1a88c805a982f9800a353a7c434f139342f102a1a8d1502d6dca055f2fca91)), every result read by its owner, and a withdrawal ([requested](https://testnet.bscscan.com/tx/0xbe64a2bd0f5814eefd005f92c326bf44f09fc5bfc5b5d72afaf4e69cec7a8820), [paid](https://testnet.bscscan.com/tx/0x491076c0702137a44406b117f190ade8b53508eab5686ed772237336b44551f9)) |
| Mainnet readiness | [Path to mainnet](../README.md#path-to-mainnet), [threat model](../THREAT-MODEL.md#not-handled) | Testnet today. Contract tests, a threat model and a written path are in place |
