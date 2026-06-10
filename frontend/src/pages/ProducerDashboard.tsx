import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import TxStatus from "../components/TxStatus";
import { GENESIS } from "../config";

export default function ProducerDashboard() {
  const { createBatch, isConnected } = useBatchRegistry();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    productType: "",
    parcelId:    "",
    harvestDate: "",
    ipfsRef:     "",
  });
  const [busy,  setBusy]  = useState(false);
  const [txid,  setTxid]  = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setTxid(null);
    setBusy(true);
    try {
      const harvestDate = form.harvestDate
        ? Math.floor(new Date(form.harvestDate).getTime() / 1000)
        : 0;
      const id = await createBatch({
        productType: form.productType,
        parcelId:    form.parcelId,
        harvestDate,
        ipfsRef:     form.ipfsRef,
      });
      setTxid(id);
      setForm({ productType: "", parcelId: "", harvestDate: "", ipfsRef: "" });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!isConnected) return (
    <div className="page page-center">
      <div className="card">
        <p>Connectez votre wallet VeWorld pour accéder au dashboard producteur.</p>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="card">
        <h1 className="page-title">🌱 Dashboard Producteur</h1>
        <p className="text-muted">Créez un nouveau lot de production.</p>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Type de produit *</label>
            <input
              name="productType"
              placeholder="ex : Tomates cerises bio"
              value={form.productType}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Identifiant de parcelle</label>
            <input
              name="parcelId"
              placeholder="ex : PARCELLE-PROVENCE-42"
              value={form.parcelId}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Date de récolte</label>
            <input
              name="harvestDate"
              type="date"
              value={form.harvestDate}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Référence IPFS (hash ou CID des certificats)</label>
            <input
              name="ipfsRef"
              placeholder="ex : QmXyz..."
              value={form.ipfsRef}
              onChange={handleChange}
            />
          </div>

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Envoi en cours…" : "Créer le lot"}
            </button>
          </div>
        </form>

        <TxStatus txid={txid} error={error} network={GENESIS} />

        {txid && (
          <div className="hint-box">
            <p>Transaction soumise. Attendez la confirmation, puis consultez votre lot :</p>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate("/")}
            >
              Voir l'historique
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
