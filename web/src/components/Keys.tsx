import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Key, LockKey } from "@phosphor-icons/react";
import { ZamaLogo } from "./Logos";

const KEY_SERVICE = "Zama's key service";
const PARTIES = ["Outsiders", "Seller", "Each buyer", KEY_SERVICE];
const ROWS: [string, boolean[]][] = [
  ["Block size", [false, true, true, true]],
  ["Seller's minimum", [false, true, false, true]],
  ["A buyer's own bid", [false, false, true, true]],
  ["Sale price and winner", [false, true, false, true]],
  ["A buyer's own result", [false, true, true, true]],
];

export function Keys() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hung", {
          rotation: () => gsap.utils.random(-50, 50),
          transformOrigin: "50% 0%",
          duration: 1.6,
          ease: "elastic.out(1, 0.25)",
          stagger: 0.05,
          scrollTrigger: { trigger: ".cabinet", start: "top 70%" },
        });
      });
    },
    { scope: root },
  );
  const jingle = (event: React.PointerEvent<HTMLTableRowElement>) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(event.currentTarget.querySelectorAll(".hung"), { rotation: 22 }, { rotation: 0, duration: 1.2, ease: "elastic.out(1, 0.25)", stagger: 0.05, overwrite: true });
  };

  return (
    <section className="keys" id="keys" ref={root} aria-labelledby="keys-title">
      <h2 id="keys-title">Who can read what</h2>
      <div className="cabinet">
        <table>
          <thead>
            <tr>
              <td />
              {PARTIES.map((party) => (
                <th key={party} scope="col">
                  {party === KEY_SERVICE ? <><ZamaLogo />key service</> : party}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, holders]) => (
              <tr key={label} onPointerEnter={jingle}>
                <th scope="row">{label}</th>
                {holders.map((holds, i) => (
                  <td key={PARTIES[i]} className={holds ? "holds" : undefined}>
                    {holds ? <i className="hung" aria-hidden="true"><Key weight="fill" /></i> : <LockKey aria-hidden="true" />}
                    <span>{holds ? "Reads it" : "Sealed"}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="lede">
        Zama's key service could unlock every amount if enough of its operators agreed to. You trust them to refuse anyone
        without permission
      </p>
    </section>
  );
}
