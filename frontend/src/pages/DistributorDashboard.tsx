import { useState } from "react";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import TxStatus from "../components/TxStatus";
import QRCodeDisplay from "../components/QRCodeDisplay";
import FileUpload from "../components/FileUpload";
import { GENESIS } from "../config";

export default function DistributorDashboard() {
  const { addReceptionCheckpoint, isConnected } = useBatchRegistry();

  const [form, setForm] = useState({ batchId: "", storeId: "", location: "" });
  const [ipfsRef, setIpfsRef] = useState("");
  const [busy,    setBusy]    = useState(false);
  const [txid,    setTxid]    = useState<string | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const [scanned, setScanned] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setTxid(null); setBusy(true);
    try {
      const id = await addReceptionCheckpoint({
        batchId: form.batchId, storeId: form.storeId,
        location: form.location, ipfsRef,
      });
      setTxid(id);
      setScanned(form.batchId);
      setForm({ batchId: "", storeId: "", location: "" });
      setIpfsRef("");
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
        <h1 className="page-title">🏪 Dashboard Distributeur</h1>
        <p className="text-muted">Confirmez la réception d'un lot en magasin.</p>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>ID du lot *</label>
            <input name="batchId" placeholder="0xabc…"
              value={form.batchId} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Code magasin *</label>
            <input name="storeId" placeholder="ex : NATURALIA-PARIS-11"
              value={form.storeId} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Adresse du magasin *</label>
            <input name="location" placeholder="48 Rue Oberkampf, 75011 Paris"
              value={form.location} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Bon de réception (uploadé sur IPFS)</label>
            <FileUpload onCid={setIpfsRef} label="Bon de livraison, photo…" />
            <input style={{ marginTop: ".5rem" }} placeholder="…ou CID IPFS existant"
              value={ipfsRef} onChange={(e) => setIpfsRef(e.target.value)} />
          </div>

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Envoi…" : "Confirmer la réception"}
            </button>
          </div>
        </form>

        <TxStatus txid={txid} error={error} network={GENESIS} />

        {scanned && (
          <div className="hint-box">
            <p>Réception enregistrée ! QR code à coller sur le produit :</p>
            <QRCodeDisplay batchId={scanned} />
          </div>
        )}
      </div>
    </div>
  );
}
