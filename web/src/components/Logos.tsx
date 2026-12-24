/** Logos of the technology BlindRFQ runs on. Sources and rules: public/brand/partners/SOURCES.md */
const PATH = "/brand/partners";

export function BnbChainLogo() {
  return <img className="tech-logo bnb" src={`${PATH}/bnb-chain-logo.svg`} alt="BNB Chain" width="319" height="56" />;
}

export function ZamaLogo({ ink = "white" }: { ink?: "white" | "black" }) {
  return <img className="tech-logo zama" src={`${PATH}/zama-logo-${ink}.svg`} alt="Zama" width="116" height="24" />;
}
