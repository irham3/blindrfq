import { useSyncExternalStore } from "react";
import type { Address, Hash } from "viem";
import { parseSent, type Sent } from "./sent";
import { load, save } from "./storage";

/** Hashes that a running action on this page waits for itself. */
const watched = new Set<Hash>();
const listeners = new Set<() => void>();
let version = 0;

function changed() {
  version += 1;
  for (const listener of listeners) listener();
}

const storageKey = (account: Address) => `blindrfq-sent-${account.toLowerCase()}`;

/** Every transaction the chain has not decided yet, also those an action on this page still waits for. */
export const saved = (account: Address) => parseSent(load(storageKey(account)));

/** Called with the hash as soon as the wallet gives it, before waiting for anything. */
export function remember(account: Address, sent: Sent): void {
  watched.add(sent.hash);
  save(storageKey(account), JSON.stringify([...saved(account), sent]));
}

/** The chain has decided about it. */
export function forget(account: Address, hash: Hash): void {
  watched.delete(hash);
  save(storageKey(account), JSON.stringify(saved(account).filter((sent) => sent.hash !== hash)));
  changed();
}

/** The action stopped waiting. From here on the page watches it. */
export function handOver(hash: Hash): void {
  watched.delete(hash);
  changed();
}

/** Sent before a reload, from another tab, or given up on after a long wait. */
export const undecided = (account: Address): Sent[] => saved(account).filter(({ hash }) => !watched.has(hash));

/** Runs `listener` whenever the list changes. Returns the way to stop. */
export function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", changed);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", changed);
  };
}

export function useUndecided(account: Address): Sent[] {
  useSyncExternalStore(subscribe, () => version);
  return undecided(account);
}
