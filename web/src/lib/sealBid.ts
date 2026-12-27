import { web } from "@zama-fhe/sdk/web";
import { generatePrivateKey } from "viem/accounts";
import { backupRpcUrl, rpcUrl } from "../config";
import { toUnits } from "./amount";
import { deployment } from "./deployment";
import { Notice, within } from "./notice";
import { createParty } from "./party";

/**
 * Encrypts a bid for the desk exactly as a real one, under a key made for this one call, and returns the
 * code the contract would store for it.
 * Nothing goes to the contract, so it needs no wallet and no gas.
 */
export async function sealBid(total: number): Promise<string> {
  if (!deployment) throw new Notice("The contracts are not on BSC testnet yet");
  const party = createParty({ privateKey: generatePrivateKey(), desk: deployment.desk, rpcUrl, backupRpcUrl, relayer: web() });
  const { encryptedValues } = await within(party.encrypt([toUnits(String(total))]), "Zama did not answer in 90 seconds");
  const [code] = encryptedValues;
  if (!code) throw new Notice("Zama returned no code");
  return code;
}
