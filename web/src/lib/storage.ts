/** Stands in when the browser blocks storage. Lasts until the page is closed. */
const memory = new Map<string, string>();
let told = false;

/** Uses the browser's storage, or `instead` when the browser refuses it. */
function attempt<T>(action: (storage: Storage) => T, instead: () => T): T {
  try {
    return action(localStorage);
  } catch (error) {
    if (!told) console.warn("Storage is blocked, so this page forgets when it closes", error);
    told = true;
    return instead();
  }
}

export const load = (key: string): string | undefined =>
  attempt(
    (storage) => storage.getItem(key) ?? undefined,
    () => memory.get(key),
  );

export const save = (key: string, value: string): void =>
  attempt(
    (storage) => storage.setItem(key, value),
    () => void memory.set(key, value),
  );

export const drop = (key: string): void =>
  attempt(
    (storage) => storage.removeItem(key),
    () => void memory.delete(key),
  );
