const KEY = "lot";

/** The lot a bidder was invited to, from a link such as `/?lot=3#desk`. */
export function invitedLot(): bigint | undefined {
  if (typeof location === "undefined") return undefined; // while prerendering
  const id = new URLSearchParams(location.search).get(KEY);
  return id && /^[1-9]\d{0,8}$/.test(id) ? BigInt(id) : undefined;
}

export const inviteLink = (lot: bigint) => `${location.origin}/?${KEY}=${lot}#desk`;
