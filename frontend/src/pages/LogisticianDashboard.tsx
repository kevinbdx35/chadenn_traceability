import { useState } from "react";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import TxStatus from "../components/TxStatus";
import FileUpload from "../components/FileUpload";
import { GENESIS } from "../config";

export default function LogisticianDashboard() {
  const { addTransportCheckpoint, isConnected } = useBatchRegistry();

  const [form, setForm] = useState({
    batchId: "", tempMin: "", tempMax: "", durationMinutes: "",
  });
  const [ipfsRef, setIpfsRef] = useState("");
  const [busy,    setBusy]    = useState(false);
  const [txid,    setTxid]    = useState<string | null>(null);
  const [error,   setError]   = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setTxid(null); setBusy(true);
    try {
      const id = await addTransportCheckpoint({
        batchId: form.batchId, tempMin: Number(form.tempMin),
        tempMax: Number(form.tempMax), durationMinutes: Number(form.durationMinutes), ipfsRef,
      });
      setTxid(id);
      setForm({ batchId: "", tempMin: "", tempMax: "", durationMinutes: "" });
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
        <h1 className="page-title">🚛 Dashboard Logisticien</h1>
        <p className="text-muted">Enregistrez un checkpoint de transport.</p>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>ID du lot *</label>
            <input name="batchId" placeholder="0xabc…"
              value={form.batchId} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Temp. min (°C) *</label>
              <input name="tempMin" type="number" placeholder="-2"
                value={form.tempMin} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Temp. max (°C) *</label>
              <input name="tempMax" type="number" placeholder="8"
                value={form.tempMax} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label>Durée de transport (minutes) *</label>
            <input name="durationMinutes" type="number" min="0" placeholder="180"
              value={form.durationMinutes} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Rapport de transport (uploadé sur IPFS)</label>
            <FileUpload onCid={setIpfsRef} label="Rapport PDF, bon de livraison…" />
            <input style={{ marginTop: ".5rem" }} placeholder="…ou CID IPFS existant"
              value={ipfsRef} onChange={(e) => setIpfsRef(e.target.value)} />
          </div>

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Envoi…" : "Enregistrer le transport"}
            </button>
          </div>
        </form>

        <TxStatus txid={txid} error={error} network={GENESIS} />
      </div>
    </div>
  );
}
