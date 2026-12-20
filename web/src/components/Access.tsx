const PARTIES = ["Anyone", "Seller", "Invited makers"];

const ROWS: [string, boolean[]][] = [
  ["Addresses, pair, deadline", [true, true, true]],
  ["Block size", [false, true, true]],
  ["Floor", [false, true, false]],
  ["Sale price and winner", [false, true, false]],
];

export function Access() {
  return (
    <section aria-labelledby="access-title">
      <h2 id="access-title">Who can read what</h2>
      <table className="access">
        <thead>
          <tr>
            <td />
            {PARTIES.map((party) => (
              <th key={party} scope="col">
                {party}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([label, readers]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {readers.map((reads, index) => (
                <td key={PARTIES[index]}>
                  {reads ? "Reads it" : <span className="bar" role="img" aria-label="Sealed" />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">A quote is readable by the maker who sent it. Whether a maker won is readable by that maker.</p>
    </section>
  );
}
