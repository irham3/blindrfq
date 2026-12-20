import { useState } from "react";
import { useEncrypt } from "@zama-fhe/react-sdk";

// Spike S2: prove the browser can encrypt a euint64 for chain 97 through the Zama testnet relayer.
// Any well-formed addresses work for encryption; decryption needs a deployed contract and is tested after deploy.
const SPIKE_CONTRACT = "0x0000000000000000000000000000000000000001";
const SPIKE_USER = "0x0000000000000000000000000000000000000002";

export function App() {
  const encrypt = useEncrypt();
  const [result, setResult] = useState<string>("");

  async function run() {
    const started = performance.now();
    const out = await encrypt.mutateAsync({
      values: [{ value: 42n, type: "euint64" }],
      contractAddress: SPIKE_CONTRACT,
      userAddress: SPIKE_USER,
    });
    const ms = Math.round(performance.now() - started);
    setResult(`handles=${out.encryptedValues.length} proofBytes=${(out.inputProof.length - 2) / 2} ms=${ms}`);
  }

  return (
    <main>
      <h1>BlindRFQ spike S2</h1>
      <button type="button" onClick={() => void run()} disabled={encrypt.isPending}>
        Encrypt 42 as euint64
      </button>
      <output id="spike-result">{encrypt.error ? `error: ${encrypt.error.message}` : result}</output>
    </main>
  );
}
