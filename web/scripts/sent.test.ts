import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSent } from "../src/lib/sent.ts";

const good = { hash: `0x${"ab".repeat(32)}`, label: "Opening the lot", more: false, at: 1 };

test("a saved list survives damage around it", () => {
  assert.deepEqual(parseSent(JSON.stringify([good, { hash: "0x12" }, null])), [good]);
  assert.deepEqual(parseSent("not json"), []);
  assert.deepEqual(parseSent('{"hash":1}'), []);
});
