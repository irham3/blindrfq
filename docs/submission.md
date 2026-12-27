# Submission: Zama track, BNB Chain Privacy Hackathon

Built on <picture><source media="(prefers-color-scheme: dark)" srcset="../web/public/brand/partners/bnb-chain-logo.svg"><img src="../web/public/brand/partners/bnb-chain-logo-black.svg" alt="BNB Chain" height="20"></picture> and uses <picture><source media="(prefers-color-scheme: dark)" srcset="../web/public/brand/partners/zama-logo-white.svg"><img src="../web/public/brand/partners/zama-logo-black.svg" alt="Zama" height="16"></picture>. The logos belong to their owners, who do not endorse this project.

| Requirement or judging line | Where it is met | State |
|---|---|---|
| Codebase | This repository | Done |
| App website | https://blindrfq.pages.dev explains it, https://blindrfq.pages.dev/app is the app | Done |
| Live web demo | Without a wallet, a visitor can encrypt a bid on the first screen and read every lot at [/app](https://blindrfq.pages.dev/app). [Docs](https://blindrfq.pages.dev/docs) | Done. Trading needs a wallet with a little tBNB |
| BSC testnet deployment | [`0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B`](https://testnet.bscscan.com/address/0xDbdC1C6e71aDA4f8bBC01811A08Fc9382594558B), source verified on Sourcify. [Addresses and hashes](../README.md#addresses) | Done |
| 3-minute video | https://youtu.be/2cz_PSwzHDM | Done, 2:11 |
| X thread or article | | Drafted, not posted yet |
| Partner technology | Zama FHE compares the bids and settles in [`BlindRFQ.sol`](../contracts/src/BlindRFQ.sol). Compute cost in the [README](../README.md#compute-cost) | Done |
| Use case | [README: the problem](../README.md#the-problem) | Done |
| Confidentiality design | [README: who can read what](../README.md#who-can-read-what), [threat model](../THREAT-MODEL.md) | Done |
| Functionality | Contract tests in `contracts/test/`, and [one full sale on BSC testnet](testnet-run.json), from deposit to payout. [Settlement](https://testnet.bscscan.com/tx/0xe4e2e1fe2123c13bbe3998411cbabb38ca0759929f7c46b7e7c4af40e4163004) | Done. Settling four quotes uses 15.5% of the compute cap |
| UX | The front page explains the sale without a wallet. In the app, one wallet can play every side with test buyers | Partly: deposit, request, quotes and settlement pass in the production build on a fork. Unsealing and withdrawals wait for testnet |
| Mainnet readiness | [Path to mainnet](../README.md#path-to-mainnet), [threat model](../THREAT-MODEL.md#not-handled) | Partly: tests and a written path, no audit |
