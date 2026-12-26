/**
 * Plays one full sale against a deployed desk, with real encryption by Zama's testnet relayer: one seller,
 * four makers, settlement, each party reading its own result, a refused read, and a two-step withdrawal.
 *
 * With REHEARSAL=1 the chain is a local fork. Zama's key service does not know the fork, so decryption and
 * the second withdrawal step are skipped there and reported as skipped.
 */
import { writeFileSync } from "node:fs";
import { node } from "@zama-fhe/sdk/node";
import {
  concat, createPublicClient, getAddress, http, isHex, keccak256, parseEventLogs, parseUnits, toHex, type Hex,
} from "viem";
import { bscTestnet } from "viem/chains";
import { blindRFQAbi } from "../src/abi/BlindRFQ.ts";
import { mockTokenAbi } from "../src/abi/MockToken.ts";
import { createParty } from "../src/lib/party.ts";

const SIZE = parseUnits("500", 6);
const FLOOR = parseUnits("298000", 6);
const MAKER_FUNDS = parseUnits("400000", 6);
const QUOTES = ["296500", "301200", "299000", "297400"].map((quote) => parseUnits(quote, 6));
const WINNER = 1;
const WITHDRAWAL = parseUnits("100000", 6);
const WINDOW_SECONDS = 180n;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const rehearsal = process.env.REHEARSAL === "1";
const gasPrice = BigInt(env("GAS_PRICE"));
/** A maker spends about 0.95 million gas on its deposit and quote. */
const MAKER_GAS = 2_000_000n * gasPrice;
// A fork fetches each storage slot from the public node on first use, so settling alone can take over ten seconds.
const timeout = rehearsal ? 120_000 : undefined;
const rpcUrl = env("RPC_URL");
const key = env("DEPLOYER_PRIVATE_KEY");
if (!isHex(key)) throw new Error("DEPLOYER_PRIVATE_KEY must start with 0x");
const desk = getAddress(env("DESK"));
const base = getAddress(env("BASE"));
const quoteToken = getAddress(env("QUOTE"));

const chain = createPublicClient({ chain: bscTestnet, transport: http(rpcUrl, { retryCount: 5, timeout }) });
const evidence: { step: string; hash: Hex; gas: string }[] = [];
const party = (privateKey: Hex) =>
  createParty({
    privateKey,
    desk,
    rpcUrl,
    relayer: node(),
    gasPrice,
    timeout,
    onMined: (step, { transactionHash, gasUsed }) => evidence.push({ step, hash: transactionHash, gas: gasUsed.toString() }),
  });

function expect(what: string, actual: unknown, wanted: unknown) {
  if (String(actual) !== String(wanted)) throw new Error(`${what}: expected ${String(wanted)}, read ${String(actual)}`);
  console.log(`  ok  ${what}`);
}

const seller = party(key);
// Derived from the deployer key, so the test makers can be recovered without storing more keys.
const makers = QUOTES.map((_, index) => party(keccak256(concat([key, toHex(`blindrfq maker ${index}`)]))));

console.log("1. Fund four test makers and deposit");
for (const maker of makers) {
  if ((await chain.getBalance({ address: maker.address })) < MAKER_GAS / 2n) {
    await seller.pay(maker.address, MAKER_GAS);
  }
}
await Promise.all([seller.deposit(base, SIZE), ...makers.map((maker) => maker.deposit(quoteToken, MAKER_FUNDS))]);

console.log("2. Encrypt the terms and four quotes with Zama's relayer");
const [terms, ...sealedQuotes] = await Promise.all([
  seller.encrypt([SIZE, FLOOR]),
  ...makers.map((maker, index) => maker.encrypt([QUOTES[index]!])),
]);

console.log("3. Open the request and send the quotes");
const { timestamp } = await chain.getBlock();
const deadline = timestamp + WINDOW_SECONDS;
const params = { baseToken: base, quoteToken, deadline, makers: makers.map((maker) => maker.address) };
const opened = await seller.send(desk, blindRFQAbi, "createRequest", [params, ...terms.encryptedValues, terms.inputProof]);
const [created] = parseEventLogs({ abi: blindRFQAbi, logs: opened.logs, eventName: "RequestCreated" });
if (!created) throw new Error("RequestCreated is missing from the receipt");
const id = created.args.requestId;
const quoteArgs = (index: number) => [id, sealedQuotes[index]!.encryptedValues[0], sealedQuotes[index]!.inputProof];
const copied = await makers[0]!.send(desk, blindRFQAbi, "submitQuote", quoteArgs(1)).then(() => false, () => true);
expect("a maker cannot send a copy of another maker's sealed quote", copied, true);
await Promise.all(makers.map((maker, index) => maker.send(desk, blindRFQAbi, "submitQuote", quoteArgs(index))));

console.log("4. Wait for the deadline and settle");
if (rehearsal) {
  await chain.request({ method: "evm_increaseTime" as never, params: [Number(WINDOW_SECONDS)] as never });
  await chain.request({ method: "evm_mine" as never, params: [] as never });
} else {
  while ((await chain.getBlock()).timestamp < deadline) await new Promise((resolve) => setTimeout(resolve, 3000));
}
await seller.send(desk, blindRFQAbi, "settle", [id]);

const reads = { address: desk, abi: blindRFQAbi } as const;
if (rehearsal) {
  console.log("5. Skipped on a fork: decryption, the refused read and the withdrawal payout");
  await seller.send(desk, blindRFQAbi, "requestWithdrawal", [quoteToken, WITHDRAWAL]);
} else {
  console.log("5. Each party reads its own result");
  const [, , best, bestIndex, filled] = await chain.readContract({ ...reads, functionName: "getRequestHandles", args: [id] });
  expect("the seller reads that the block sold", await seller.read(filled), true);
  expect("the seller reads the price", await seller.read(best), QUOTES[WINNER]);
  expect("the seller reads the winner", await seller.read(bestIndex), WINNER);
  for (const [index, maker] of makers.entries()) {
    const won = await chain.readContract({ ...reads, functionName: "wonBy", args: [id, maker.address] });
    expect(`maker ${index + 1} reads only its own result`, await maker.read(won), index === WINNER);
  }
  const refused = await makers[0]!.read(best).then(() => false, (error: Error) => error.name);
  expect("a losing maker is refused the price", refused !== false, true);
  console.log(`      refusal: ${String(refused)}`);

  console.log("6. Withdraw with a proof from the key service");
  const requested = await seller.send(desk, blindRFQAbi, "requestWithdrawal", [quoteToken, WITHDRAWAL]);
  const [event] = parseEventLogs({ abi: blindRFQAbi, logs: requested.logs, eventName: "WithdrawalRequested" });
  if (!event) throw new Error("WithdrawalRequested is missing from the receipt");
  const [, , , approved] = await chain.readContract({ ...reads, functionName: "getWithdrawal", args: [event.args.withdrawalId] });
  const proof = await seller.sdk.decryption.decryptPublicValues([approved]);
  await seller.send(desk, blindRFQAbi, "finalizeWithdrawal", [event.args.withdrawalId, proof.abiEncodedClearValues, proof.decryptionProof]);
  const paid = await chain.readContract({ address: quoteToken, abi: mockTokenAbi, functionName: "balanceOf", args: [seller.address] });
  expect("the payout reached the seller's wallet", paid >= WITHDRAWAL, true);
}

for (const { step, gas, hash } of evidence.filter(({ step }) => !["faucet", "approve", "fund"].includes(step))) {
  console.log(`  ${step.padEnd(20)} gas ${gas.padStart(9)}  ${hash}`);
}
if (process.env.EVIDENCE_OUT) {
  writeFileSync(process.env.EVIDENCE_OUT, `${JSON.stringify({ chainId: 97, rehearsal, desk, base, quote: quoteToken, requestId: id.toString(), transactions: evidence }, null, 2)}\n`);
}
console.log(rehearsal ? "Rehearsal passed" : "Full sale passed on BSC testnet");
process.exit(0); // the encryption workers keep the process alive
