/** Logos of the technology BlindRFQ runs on. Sources and rules: public/brand/partners/SOURCES.md */
const PATH = "/brand/partners";

/** Only beside the words "BNB Chain", so it needs no text of its own. */
export function BnbSymbol() {
  return <img className="bnb-symbol" src={`${PATH}/bnb-chain-symbol.svg`} alt="" width="20" height="20" />;
}

export function ZamaLogo() {
  return <img className="zama" src={`${PATH}/zama-logo-white.svg`} alt="Zama" width="116" height="24" />;
}
