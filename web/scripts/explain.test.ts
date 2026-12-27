import assert from "node:assert/strict";
import { test } from "node:test";
import { BaseError, HttpRequestError, UserRejectedRequestError } from "viem";
import { explain } from "../src/lib/explain.ts";

test("a dead connection names the side that is down", () => {
  const chain = new BaseError("read failed", { cause: new HttpRequestError({ url: "https://rpc.example" }) });
  assert.match(explain(chain), /^BSC testnet is not answering/);
  assert.match(explain(new TypeError("Failed to fetch")), /^Zama's servers are not answering/);
  assert.match(explain(new Error("Fetch https://relayer.example/v2/keyurl failed!")), /^Zama's servers are not answering/);
});

test("a refusal in the wallet says nothing was sent", () => {
  const refused = new BaseError("write failed", { cause: new UserRejectedRequestError(new Error("no")) });
  assert.match(explain(refused), /nothing was sent$/);
});
