# Submission: Zama track, BNB Chain Privacy Hackathon

| Requirement or judging line | Where it is met | State |
|---|---|---|
| Codebase | This repository | Done |
| App website | https://blindrfq.vercel.app | Done |
| Live web demo | The example on the page works without a wallet | Partly: trading needs the deployment |
| BSC testnet deployment | `contracts/script/Deploy.s.sol` | Not done |
| 3-minute video | | Not done |
| X post | | Not done |
| Use case | [README: the problem](../README.md#the-problem) | Done |
| Confidentiality design | [README: who can read what](../README.md#who-can-read-what), [threat model](../THREAT-MODEL.md) | Done |
| Functionality | Contract tests in `contracts/test/`, and a full sale on a local chain with `scripts/local-flow.sh` | Partly: never run on BSC testnet |
| UX | The trading desk, scroll story and desk forms in `web/src/` | Partly: wallet flows untested on chain |
| Mainnet readiness | [Threat model: not handled](../THREAT-MODEL.md#not-handled) | Not ready: no audit |
