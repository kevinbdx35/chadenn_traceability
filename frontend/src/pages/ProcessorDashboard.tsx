import { useState } from "react";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import TxStatus from "../components/TxStatus";
import { GENESIS } from "../config";

type Mode = "transform" | "split";

export default function ProcessorDashboard() {
  const { addTransformationCheckpoint, splitBatch, isConnected } = useBatchRegistry();
  const [mode,  setMode]  = useState<Mode>("transform");
  const [busy,  setBusy]  = useState(false);
  const [txid,  setTxid]  = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Transformation / merge
  const [mergeForm, setMergeForm] = useState({
    inputIds:    "",
    productType: "",
    process:     "",
    ipfsRef:     "",
  });

  // Split
  const [splitForm, setSplitForm] = useState({
    parentId: "",
    ipfsRef:  "",
  });
  const [splitChildren, setSplitChildren] = useState([
    { productType: "", parcelId: "", ipfsRef: "" },
    { productType: "", parcelId: "", ipfsRef: "" },
  ]);

  async function handleMerge(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setTxid(null); setBusy(true);
    try {
      const ids = mergeForm.inputIds.split(",").map((s) => s.trim()).filter(Boolean);
      const id  = await addTransformationCheckpoint({
        inputBatchIds: ids,
        productType:   mergeForm.productType,
        ipfsRef:       mergeForm.ipfsRef,
        process:       mergeForm.process,
      });
      setTxid(id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleSplit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setTxid(null); setBusy(true);
    try {
      const id = await splitBatch({
        parentBatchId: splitForm.parentId,
        children:      splitChildren.filter((c) => c.productType),
      });
      setTxid(id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!isConnected) return (
    <div className="page page-center">
      <div className="card"><p>Connectez votre wallet VeWorld.</p></div>
    </div>
  );

  return (
    <div className="page">
      <div className="card">
        <h1 className="page-title">⚙️ Dashboard Transformateur</h1>

        <div className="tab-bar">
          <button
            className={`tab ${mode === "transform" ? "tab-active" : ""}`}
            onClick={() => { setMode("transform"); setTxid(null); setError(null); }}
          >
            Transformation / Fusion
          </button>
          <button
            className={`tab ${mode === "split" ? "tab-active" : ""}`}
            onClick={() => { setMode("split"); setTxid(null); setError(null); }}
          >
            Découpe / Split
          </button>
        </div>

        {mode === "transform" && (
          <form className="form" onSubmit={handleMerge}>
            <p className="text-muted">
              Fusionnez un ou plusieurs lots d'entrée en un nouveau lot transformé.
            </p>
            <div className="form-group">
              <label>IDs des lots d'entrée (séparés par des virgules) *</label>
              <input
                placeholder="0xabc..., 0xdef..."
                value={mergeForm.inputIds}
                onChange={(e) => setMergeForm({ ...mergeForm, inputIds: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Produit de sortie *</label>
              <input
                placeholder="ex : Sauce tomate bio"
                value={mergeForm.productType}
                onChange={(e) => setMergeForm({ ...mergeForm, productType: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Procédé de transformation *</label>
              <input
                placeholder="ex : Cuisson 45min à 90°C"
                value={mergeForm.process}
                onChange={(e) => setMergeForm({ ...mergeForm, process: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Référence IPFS (recette, certifs)</label>
              <input
                placeholder="QmXyz..."
                value={mergeForm.ipfsRef}
                onChange={(e) => setMergeForm({ ...mergeForm, ipfsRef: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Envoi…" : "Enregistrer la transformation"}
              </button>
            </div>
          </form>
        )}

        {mode === "split" && (
          <form className="form" onSubmit={handleSplit}>
            <p className="text-muted">
              Divisez un lot parent en plusieurs lots enfants.
            </p>
            <div className="form-group">
              <label>ID du lot parent *</label>
              <input
                placeholder="0xabc..."
                value={splitForm.parentId}
                onChange={(e) => setSplitForm({ ...splitForm, parentId: e.target.value })}
                required
              />
            </div>
            <h3 className="sub-title">Lots enfants</h3>
            {splitChildren.map((child, i) => (
              <div key={i} className="form-row">
                <input
                  placeholder="Type de produit *"
                  value={child.productType}
                  onChange={(e) => {
                    const next = [...splitChildren];
                    next[i] = { ...next[i], productType: e.target.value };
                    setSplitChildren(next);
                  }}
                />
                <input
                  placeholder="Parcelle / Code"
                  value={child.parcelId}
                  onChange={(e) => {
                    const next = [...splitChildren];
                    next[i] = { ...next[i], parcelId: e.target.value };
                    setSplitChildren(next);
                  }}
                />
                <input
                  placeholder="IPFS ref"
                  value={child.ipfsRef}
                  onChange={(e) => {
                    const next = [...splitChildren];
                    next[i] = { ...next[i], ipfsRef: e.target.value };
                    setSplitChildren(next);
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSplitChildren([
                ...splitChildren,
                { productType: "", parcelId: "", ipfsRef: "" }
              ])}
            >
              + Ajouter un lot enfant
            </button>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Envoi…" : "Enregistrer le split"}
              </button>
            </div>
          </form>
        )}

        <TxStatus txid={txid} error={error} network={GENESIS} />
      </div>
    </div>
  );
}
