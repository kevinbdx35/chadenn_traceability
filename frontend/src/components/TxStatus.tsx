interface Props {
  txid:    string | null;
  error:   string | null;
  network: "solo" | "test" | "main";
}

const EXPLORER: Record<string, string> = {
  solo: "http://localhost:8669/transactions",
  test: "https://explore-testnet.vechain.org/transactions",
  main: "https://explore.vechain.org/transactions",
};

export default function TxStatus({ txid, error, network }: Props) {
  if (error) {
    return (
      <div className="tx-status tx-error">
        ❌ Erreur : {error}
      </div>
    );
  }
  if (txid) {
    const explorerUrl = `${EXPLORER[network]}/${txid}`;
    return (
      <div className="tx-status tx-success">
        ✅ Transaction soumise :{" "}
        <a href={explorerUrl} target="_blank" rel="noreferrer">
          {txid.slice(0, 14)}…
        </a>
      </div>
    );
  }
  return null;
}
