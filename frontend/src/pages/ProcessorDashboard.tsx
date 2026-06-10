import { useState } from "react";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import TxStatus from "../components/TxStatus";
import FileUpload from "../components/FileUpload";
import { GENESIS } from "../config";

type Mode = "transform" | "split";

export default function ProcessorDashboard() {
  const { addTransformationCheckpoint, splitBatch, isConnected } = useBatchRegistry();
  const [mode,  setMode]  = useState<Mode>("transform");
  const [busy,  setBusy]  = useState(false);
  const [txid,  setTxid]  = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mergeForm, setMergeForm] = useState({ inputIds: "", productType: "", process: "" });
  const [mergeIpfs, setMergeIpfs] = useState("");

  const [splitParentId, setSplitParentId] = useState("");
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
        inputBatchIds: ids, productType: mergeForm.productType,
        ipfsRef: mergeIpfs, process: mergeForm.process,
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
        parentBatchId: splitParentId,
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
      <div className="card"><p>Connectez votre wallet.</p></div>
    </div>
  );

  return (
    <div className="page">
      <div className="card">
        <h1 className="page-title">⚙️ Dashboard Transformateur</h1>

        <div className="tab-bar">
          <button className={`tab ${mode === "transform" ? "tab-active" : ""}`}
            onClick={() => { setMode("transform"); setTxid(null); setError(null); }}>
            Transformation / Fusion
          </button>
          <button className={`tab ${mode === "split" ? "tab-active" : ""}`}
            onClick={() => { setMode("split"); setTxid(null); setError(null); }}>
            Découpe / Split
          </button>
        </div>

        {mode === "transform" && (
          <form className="form" onSubmit={handleMerge}>
            <p className="text-muted">Fusionnez un ou plusieurs lots d'entrée.</p>
            <div className="form-group">
              <label>IDs des lots d'entrée (séparés par des virgules) *</label>
              <input placeholder="0xabc..., 0xdef..."
                value={mergeForm.inputIds}
                onChange={(e) => setMergeForm({ ...mergeForm, inputIds: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label>Produit de sortie *</label>
              <input placeholder="ex : Sauce tomate bio"
                value={mergeForm.productType}
                onChange={(e) => setMergeForm({ ...mergeForm, productType: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label>Procédé de transformation *</label>
              <input placeholder="ex : Cuisson 45min à 90°C"
                value={mergeForm.process}
                onChange={(e) => setMergeForm({ ...mergeForm, process: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label>Recette / Certificats (uploadé sur IPFS)</label>
              <FileUpload onCid={setMergeIpfs} label="Recette, fiche de transformation…" />
              <input style={{ marginTop: ".5rem" }} placeholder="…ou CID IPFS existant"
                value={mergeIpfs} onChange={(e) => setMergeIpfs(e.target.value)} />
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
            <p className="text-muted">Divisez un lot parent en plusieurs lots enfants.</p>
            <div className="form-group">
              <label>ID du lot parent *</label>
              <input placeholder="0xabc…"
                value={splitParentId}
                onChange={(e) => setSplitParentId(e.target.value)}
                required />
            </div>
            <h3 className="sub-title">Lots enfants</h3>
            {splitChildren.map((child, i) => (
              <div key={i} className="form-row">
                <input placeholder="Type de produit *" value={child.productType}
                  onChange={(e) => {
                    const next = [...splitChildren];
                    next[i] = { ...next[i], productType: e.target.value };
                    setSplitChildren(next);
                  }} />
                <input placeholder="Parcelle / Code" value={child.parcelId}
                  onChange={(e) => {
                    const next = [...splitChildren];
                    next[i] = { ...next[i], parcelId: e.target.value };
                    setSplitChildren(next);
                  }} />
                <input placeholder="CID IPFS (optionnel)" value={child.ipfsRef}
                  onChange={(e) => {
                    const next = [...splitChildren];
                    next[i] = { ...next[i], ipfsRef: e.target.value };
                    setSplitChildren(next);
                  }} />
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm"
              onClick={() => setSplitChildren([...splitChildren, { productType: "", parcelId: "", ipfsRef: "" }])}>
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
