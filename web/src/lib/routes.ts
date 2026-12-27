/** Where things live in the app. Views sit in the hash, so Back works and a view can be linked. */
export const VIEWS = [
  { id: "lots", label: "Lots" },
  { id: "sell", label: "Sell" },
  { id: "bid", label: "Bid" },
  { id: "mine", label: "My lots" },
  { id: "balances", label: "Balances" },
] as const;

export type View = (typeof VIEWS)[number]["id"];

export function viewIn(hash: string): View {
  return VIEWS.find(({ id }) => hash === `#${id}`)?.id ?? "lots";
}

/** The lot a buyer was invited to, from a link such as `/app?lot=3#bid`. */
export function lotIn(search: string): bigint | undefined {
  const id = new URLSearchParams(search).get("lot");
  return id && /^[1-9]\d{0,8}$/.test(id) ? BigInt(id) : undefined;
}

export const invitePath = (lot: bigint) => `/app?lot=${lot}#bid`;

/** The app was a section of the front page once. Its old links, such as `/?lot=3#desk`, still have to open it. */
export function movedTo({ search, hash }: { search: string; hash: string }): string | undefined {
  const lot = lotIn(search);
  if (lot) return invitePath(lot);
  if (hash === "#contract") return "/docs#contract";
  return hash === "#desk" ? "/app" : undefined;
}
