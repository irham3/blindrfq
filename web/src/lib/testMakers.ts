import { web } from "@zama-fhe/sdk/web";
import { parseUnits, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAddress } from "viem/accounts";
import { backupRpcUrl, rpcUrl } from "../config";
import { DECIMALS } from "./amount";
import { Notice } from "./notice";
import { createParty, type Party } from "./party";
import { load, save } from "./storage";

export const TEST_MAKER_COUNT = 2;
export const TEST_MAKER_FUNDS = parseUnits("1000000", DECIMALS);

const isKey = (text: string): text is Hex => /^0x[0-9a-f]{64}$/i.test(text);

/** Throwaway keys, kept per desk so an open quote can still be finished after a reload. Test tokens only. */
const storageKey = (desk: Address) => `blindrfq-test-makers-${desk}`;

function readKeys(desk: Address): Hex[] {
  const keys = (load(storageKey(desk)) ?? "").split(",").filter(isKey);
  return keys.length === TEST_MAKER_COUNT ? keys : [];
}

export function testMakerAddresses(desk: Address): Address[] {
  return readKeys(desk).map((key) => privateKeyToAddress(key));
}

export function createTestMakers(desk: Address): Address[] {
  if (readKeys(desk).length === 0) {
    save(storageKey(desk), Array.from({ length: TEST_MAKER_COUNT }, generatePrivateKey).join(","));
  }
  return testMakerAddresses(desk);
}

const parties = new Map<Address, Party>();

export function testMaker(desk: Address, address: Address): Party {
  const known = parties.get(address);
  if (known) return known;
  const privateKey = readKeys(desk).find((key) => privateKeyToAddress(key) === address);
  if (!privateKey) throw new Notice("This browser no longer holds the key of that test buyer");
  const party = createParty({ privateKey, desk, rpcUrl, backupRpcUrl, relayer: web() });
  parties.set(address, party);
  return party;
}
