import { money } from "./sale";

/** One line of the public record. `open` is what an ordinary contract would have logged for the same step. */
export interface Entry {
  time: string;
  event: string;
  from: string;
  address: string;
  hash: string;
  block: number;
  gas: number;
  sealed: string;
  open: string;
  meaning: string;
  openMeaning: string;
  ciphertexts?: readonly (readonly [label: string, value: string])[];
  /** An ordinary contract would show a figure here that BlindRFQ keeps encrypted. */
  leaks?: boolean;
}

/** The sale of docs/testnet-run.json, read from BSC testnet on 26 December 2026. */
export const RECORD: readonly Entry[] = [
  {
    time: "03:45:33",
    event: "Deposited",
    from: "Buyer A",
    address: "0xcfebb589…97ac9f",
    hash: "0xa8006220a82013c04bd2a42ef28b09a0185ac92350c0b5f50d480bf7064c6b87",
    block: 150_657_241,
    gas: 196_329,
    sealed: "400,000 tUSD",
    open: "400,000 tUSD",
    meaning: "Deposits are public in both cases. The amount is on the record.",
    openMeaning: "Deposits are public in both cases. The amount is on the record.",
  },
  {
    time: "03:45:33",
    event: "Deposited",
    from: "Buyer B",
    address: "0x5d7af93e…ab9483",
    hash: "0x84239578a3914532d2b182bc95947d4e7dabd80394a8db374ca47166a91237d9",
    block: 150_657_240,
    gas: 230_529,
    sealed: "400,000 tUSD",
    open: "400,000 tUSD",
    meaning: "Deposits are public in both cases. The amount is on the record.",
    openMeaning: "Deposits are public in both cases. The amount is on the record.",
  },
  {
    time: "03:45:33",
    event: "Deposited",
    from: "Buyer C",
    address: "0x90f29bef…2761fc",
    hash: "0x6606908bba1e55b512a5266ba0fd1241afa2c5e56350ffc56d1174cbccbae57d",
    block: 150_657_240,
    gas: 176_425,
    sealed: "400,000 tUSD",
    open: "400,000 tUSD",
    meaning: "Deposits are public in both cases. The amount is on the record.",
    openMeaning: "Deposits are public in both cases. The amount is on the record.",
  },
  {
    time: "03:45:33",
    event: "Deposited",
    from: "Buyer D",
    address: "0xab238f66…d787c4",
    hash: "0x4fc2de28b5f9312a782beae972df6c53b6d425ac520425844f6cea85c5b4131b",
    block: 150_657_241,
    gas: 176_425,
    sealed: "400,000 tUSD",
    open: "400,000 tUSD",
    meaning: "Deposits are public in both cases. The amount is on the record.",
    openMeaning: "Deposits are public in both cases. The amount is on the record.",
  },
  {
    time: "03:45:33",
    event: "Deposited",
    from: "Seller",
    address: "0x8b5C741A…98c190",
    hash: "0x03def64199af22143305ad55c86a4c1a8340deb8f85ee3ea3b06b6dfc7f0ffa7",
    block: 150_657_241,
    gas: 230_513,
    sealed: "500 tBNBx",
    open: "500 tBNBx",
    meaning: "Deposits are public in both cases. The amount is on the record.",
    openMeaning: "Deposits are public in both cases. The amount is on the record.",
  },
  {
    time: "03:45:56",
    event: "RequestCreated",
    from: "Seller",
    address: "0x8b5C741A…98c190",
    hash: "0x0e0f7780e54f41bd5b082ff4d3d8bb6cd7352aa7aa554d5ea3f7fdd011f4a8e6",
    block: 150_657_291,
    gas: 1_015_185,
    sealed: "0x971c…0500",
    open: "Sells 500 for 298,000 or more",
    meaning: "The seller, the four buyers and the closing time are public. The block size and the lowest price are codes.",
    openMeaning: "Everyone learns a large sale is coming, and the lowest price the seller will take.",
    ciphertexts: [["Block size", "0x971c86db2e20b6eec57642717fac11d14043a5b7aa0000000000000000610500"], ["Lowest price", "0xe29a600737d98c068977f1e31041edc8330f6238330100000000000000610500"]],
    leaks: true,
  },
  {
    time: "03:46:01",
    event: "QuoteSubmitted",
    from: "Buyer A",
    address: "0xcfebb589…97ac9f",
    hash: "0xe169df2b306d8fff0af933894ac043e7552435a16950b445a820c011204ed02b",
    block: 150_657_303,
    gas: 621_462,
    sealed: "0xfd08…0500",
    open: "296,500 tUSD",
    meaning: "The chain knows that this buyer sent a bid. The amount is a code that only the buyer can decrypt.",
    openMeaning: "The first bid is out. The next buyer only has to beat it by a little.",
    ciphertexts: [["Bid", "0xfd08dba593aea399be9e0823572cd388b7d927d7c70000000000000000610500"]],
    leaks: true,
  },
  {
    time: "03:46:01",
    event: "QuoteSubmitted",
    from: "Buyer B",
    address: "0x5d7af93e…ab9483",
    hash: "0x27dcb7c24b5e12e36d88018b2256841f83e9655c3ce02edf60c3b88c50e48e66",
    block: 150_657_303,
    gas: 623_811,
    sealed: "0x0e00…0500",
    open: "301,200 tUSD",
    meaning: "The chain knows that this buyer sent a bid. The amount is a code that only the buyer can decrypt.",
    openMeaning: "Everyone can see the best bid and stop just above it, or not bid at all.",
    ciphertexts: [["Bid", "0x0e00c69d626878d2683a3e09b8fd31b114dab254610000000000000000610500"]],
    leaks: true,
  },
  {
    time: "03:46:01",
    event: "QuoteSubmitted",
    from: "Buyer C",
    address: "0x90f29bef…2761fc",
    hash: "0xb3b506ac0b11ad1bac595af4661ada984e2c9538b109154cfbf19090f6e57f7f",
    block: 150_657_303,
    gas: 626_212,
    sealed: "0xca64…0500",
    open: "299,000 tUSD",
    meaning: "The chain knows that this buyer sent a bid. The amount is a code that only the buyer can decrypt.",
    openMeaning: "A losing bid stays public forever, with the price this buyer was ready to pay.",
    ciphertexts: [["Bid", "0xca649e7c69274fc00093b9d4094dabfa1b2a83e1aa0000000000000000610500"]],
    leaks: true,
  },
  {
    time: "03:46:01",
    event: "QuoteSubmitted",
    from: "Buyer D",
    address: "0xab238f66…d787c4",
    hash: "0x514c81b328ef79bfe29d5dbc72cc3d4080213980cb51c5ae07c370cca5081901",
    block: 150_657_303,
    gas: 628_617,
    sealed: "0x9a87…0500",
    open: "297,400 tUSD",
    meaning: "The chain knows that this buyer sent a bid. The amount is a code that only the buyer can decrypt.",
    openMeaning: "A losing bid stays public forever, with the price this buyer was ready to pay.",
    ciphertexts: [["Bid", "0x9a8727e9b4b3b8b9201be0b7f6735c4d85af9576910000000000000000610500"]],
    leaks: true,
  },
  {
    time: "03:48:57",
    event: "RequestSettled",
    from: "Seller",
    address: "0x8b5C741A…98c190",
    hash: "0xe4e2e1fe2123c13bbe3998411cbabb38ca0759929f7c46b7e7c4af40e4163004",
    block: 150_657_694,
    gas: 2_040_423,
    sealed: "Request 1, nothing else",
    open: "Sold to B for 301,200 tUSD",
    meaning: "The sale closed. The log has no price and no winner, and does not say if the block sold at all.",
    openMeaning: "The final price and the winner are public the moment the sale closes.",
    leaks: true,
  },
  {
    time: "03:49:32",
    event: "WithdrawalRequested",
    from: "Seller",
    address: "0x8b5C741A…98c190",
    hash: "0xbec26e6b140c744253dbd1a617abd52dec4c295be89bf4cebe89cf49c2bade2c",
    block: 150_657_771,
    gas: 349_566,
    sealed: "100,000 tUSD",
    open: "100,000 tUSD",
    meaning: "Withdrawals are public in both cases. The seller took out 100,000, a number that does not match the price.",
    openMeaning: "Withdrawals are public in both cases. The seller took out 100,000, a number that does not match the price.",
  },
  {
    time: "03:49:44",
    event: "WithdrawalFinalized",
    from: "Seller",
    address: "0x8b5C741A…98c190",
    hash: "0xaa25c58d5ecd4afc8f2a7f89b4e75f097a74bf1b2fdb8726153b7d7539720b16",
    block: 150_657_798,
    gas: 442_218,
    sealed: "Paid out",
    open: "Paid out",
    meaning: "Zama's key network confirmed that the sealed balance covers the amount, and the contract paid it out.",
    openMeaning: "Zama's key network confirmed that the sealed balance covers the amount, and the contract paid it out.",
  },
];

export interface Detail {
  label: string;
  value: string;
}

/** What the inspector lists for one entry. */
export function details(entry: Entry, open: boolean): Detail[] {
  const shown = open && entry.leaks
    ? [{ label: "Readable by everyone", value: entry.open }]
    : (entry.ciphertexts?.map(([label, value]) => ({ label: `${label}, encrypted`, value })) ?? [{ label: "Data", value: entry.sealed }]);
  return [
    ...shown,
    { label: "Sent by", value: entry.address },
    { label: "Block and gas used", value: `${money(entry.block)}, ${money(entry.gas)} gas` },
  ];
}
