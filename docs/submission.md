# Submission: Zama track, BNB Chain Privacy Hackathon

| Requirement or judging line | Where it is met | State |
|---|---|---|
| Codebase | This repository | Done |
| App website | https://blindrfq.vercel.app | Done |
| Live web demo | The example on the page works without a wallet | Partly: the example works, trading needs the deployment |
| BSC testnet deployment | One command, `scripts/deploy-testnet.sh`, rehearsed on a fork of BSC testnet | Not done: the deployer wallet has no tBNB |
| 3-minute video | | Not done |
| X thread or article | | Not done |
| Partner technology | Zama FHE compares the bids and settles in [`BlindRFQ.sol`](../contracts/src/BlindRFQ.sol). Compute cost in the [README](../README.md#compute-cost) | Done |
| Use case | [README: the problem](../README.md#the-problem) | Done |
| Confidentiality design | [README: who can read what](../README.md#who-can-read-what), [threat model](../THREAT-MODEL.md) | Done |
| Functionality | Contract tests in `contracts/test/`, and a full sale on a local chain with `scripts/local-flow.sh` | Partly: with real encrypted inputs and compute limits on a fork, never on BSC testnet itself. Settling four quotes uses 15.5% of the compute cap. Decryption has only run against the test stack |
| UX | The page explains the sale without a wallet, and one wallet can play every side with test buyers | Partly: deposit, request, quotes and settlement pass in the production build on a fork. Unsealing and withdrawals wait for testnet |
| Mainnet readiness | [Path to mainnet](../README.md#path-to-mainnet), [threat model](../THREAT-MODEL.md#not-handled) | Partly: tests and a written path, no audit |
