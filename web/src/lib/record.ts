/** One line of the public record. `open` is what an ordinary contract would have logged for the same step. */
export interface Entry {
  time: string;
  event: string;
  from: string;
  hash: string;
  sealed: string;
  open: string;
}

/** The sale of docs/testnet-run.json, read from BSC testnet on 26 December 2026. */
export const RECORD: readonly Entry[] = [
  { time: "03:45:56", event: "Lot opened", from: "Seller", hash: "0x0e0f7780e54f41bd5b082ff4d3d8bb6cd7352aa7aa554d5ea3f7fdd011f4a8e6", sealed: "0x971c…0500", open: "500 tBNBx for 298,000 or more" },
  { time: "03:46:01", event: "Bid sent", from: "Buyer A", hash: "0xe169df2b306d8fff0af933894ac043e7552435a16950b445a820c011204ed02b", sealed: "0xfd08…0500", open: "296,500 tUSD" },
  { time: "03:46:01", event: "Bid sent", from: "Buyer B", hash: "0x27dcb7c24b5e12e36d88018b2256841f83e9655c3ce02edf60c3b88c50e48e66", sealed: "0x0e00…0500", open: "301,200 tUSD" },
  { time: "03:46:01", event: "Bid sent", from: "Buyer C", hash: "0xb3b506ac0b11ad1bac595af4661ada984e2c9538b109154cfbf19090f6e57f7f", sealed: "0xca64…0500", open: "299,000 tUSD" },
  { time: "03:46:01", event: "Bid sent", from: "Buyer D", hash: "0x514c81b328ef79bfe29d5dbc72cc3d4080213980cb51c5ae07c370cca5081901", sealed: "0x9a87…0500", open: "297,400 tUSD" },
  { time: "03:48:57", event: "Sale closed", from: "Seller", hash: "0xe4e2e1fe2123c13bbe3998411cbabb38ca0759929f7c46b7e7c4af40e4163004", sealed: "Closed, nothing else", open: "Sold to B for 301,200 tUSD" },
];
