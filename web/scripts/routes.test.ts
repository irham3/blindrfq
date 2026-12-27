import assert from "node:assert/strict";
import { test } from "node:test";
import { invitePath, movedTo, viewIn } from "../src/lib/routes.ts";

const moved = (path: string) => movedTo(new URL(path, "https://blindrfq.pages.dev"));

test("old app and invite links lead to /app", () => {
  assert.equal(moved("/#desk"), "/app");
  assert.equal(moved("/?lot=3#desk"), "/app?lot=3#bid");
  assert.equal(moved("/?lot=3"), "/app?lot=3#bid");
});

test("the contract section moved to the docs", () => {
  assert.equal(moved("/#contract"), "/docs#contract");
});

test("other front page links stay, and a bad lot number is never passed on", () => {
  assert.equal(moved("/"), undefined);
  assert.equal(moved("/#record"), undefined);
  assert.equal(moved("/?lot=//evil.example"), undefined);
  assert.equal(moved("/?lot=0#desk"), "/app");
});

test("an invite link opens the bid view, an unknown view opens the lots", () => {
  assert.equal(viewIn(new URL(invitePath(3n), "https://blindrfq.pages.dev").hash), "bid");
  assert.equal(viewIn("#nothing"), "lots");
});
