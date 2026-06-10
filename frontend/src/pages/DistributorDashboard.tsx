import { useState } from "react";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import TxStatus from "../components/TxStatus";
import QRCodeDisplay from "../components/QRCodeDisplay";
import { GENESIS } from "../config";

export default function DistributorDashboard() {
  const { addReceptionCheckpoint, isConnected } = useBatchRegistry();

  const [form, setForm] = useState({
    batchId:  "",
    storeId:  "",
    location: "",
    ipfsRef:  "",
  });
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
        batchId:  form.batchId,
        storeId:  form.storeId,
        location: form.location,
        ipfsRef:  form.ipfsRef,
      });
      setTxid(id);
      setScanned(form.batchId);
      setForm({ batchId: "", storeId: "", location: "", ipfsRef: "" });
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
        <h1 className="page-title">🏪 Dashboard Distributeur</h1>
        <p className="text-muted">Confirmez la réception d'un lot en magasin.</p>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>ID du lot *</label>
            <input
              name="batchId"
              placeholder="0xabc..."
              value={form.batchId}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Code magasin *</label>
            <input
              name="storeId"
              placeholder="ex : NATURALIA-PARIS-11"
              value={form.storeId}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Adresse du magasin *</label>
            <input
              name="location"
              placeholder="48 Rue Oberkampf, 75011 Paris"
              value={form.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Référence IPFS (bon de réception)</label>
            <input
              name="ipfsRef"
              placeholder="QmXyz..."
              value={form.ipfsRef}
              onChange={handleChange}
            />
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
            <p>Générez le QR code à coller sur le produit :</p>
            <QRCodeDisplay batchId={scanned} />
          </div>
        )}
      </div>
    </div>
  );
}
