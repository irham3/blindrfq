/** The example request the page plays with. Figures are made up; the rules are the contract's. */
export interface Example {
  floor: number;
  quoteB: number;
}

export const INITIAL: Example = { floor: 298_000, quoteB: 301_200 };
export const BLOCK_SIZE = "500 tBNBx";

export const usd = (value: number) => `${value.toLocaleString("en-US")} tUSD`;

export function settle({ floor, quoteB }: Example) {
  const quotes = [
    { maker: "A", total: 296_500 },
    { maker: "B", total: quoteB },
    { maker: "C", total: 299_000 },
    { maker: "D", total: 297_400 },
  ];
  // The highest quote wins and a tie goes to the earlier one, as in `submitQuote`.
  const best = quotes.reduce((top, quote) => (quote.total > top.total ? quote : top));
  return { quotes, best, sold: best.total >= floor };
}
