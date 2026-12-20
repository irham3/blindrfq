import { getAddress, isAddress, type Address } from "viem";

interface Token {
  address: Address;
  symbol: string;
}

export interface Deployment {
  desk: Address;
  base: Token;
  quote: Token;
}

function read(): Deployment | null {
  const { VITE_DESK_ADDRESS: desk, VITE_BASE_ADDRESS: base, VITE_QUOTE_ADDRESS: quote } = import.meta.env;
  if (!desk || !base || !quote || !isAddress(desk) || !isAddress(base) || !isAddress(quote)) return null;
  return {
    desk: getAddress(desk),
    base: { address: getAddress(base), symbol: "tBNBx" },
    quote: { address: getAddress(quote), symbol: "tUSD" },
  };
}

export const deployment = read();
