/** An error whose message was written for the visitor. Any other error is explained in general words. */
export class Notice extends Error {
  override name = "Notice";
}

/** Zama usually answers within 30 seconds. */
const LIMIT = 90_000;

/** Gives up on a call that never ends, so no button stays busy for good. */
export function within<T>(work: Promise<T>, late: string, limit = LIMIT): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const alarm = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Notice(late)), limit);
  });
  return Promise.race([work, alarm]).finally(() => clearTimeout(timer));
}
