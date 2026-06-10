import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useBatchRegistry } from "../hooks/useBatchRegistry";
import Timeline from "../components/Timeline";
import QRCodeDisplay from "../components/QRCodeDisplay";
import type { BatchInfo } from "../types";
import { shortAddress, formatTimestamp } from "../utils/helpers";

export default function BatchPublicPage() {
  const { id: batchId } = useParams<{ id: string }>();
  const { getBatchHistory } = useBatchRegistry();

  const [batch,   setBatch]   = useState<BatchInfo | null>(null);
  const [parents, setParents] = useState<BatchInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [showQR,  setShowQR]  = useState(false);

  useEffect(() => {
    if (!batchId) return;
    setLoading(true);
    setError(null);

    getBatchHistory(batchId)
      .then(async (info) => {
        setBatch(info);
        // Résolution d'un niveau de parenté pour l'arbre de provenance
        const parentBatches = await Promise.all(
          info.parentIds.map((pid) => getBatchHistory(pid).catch(() => null))
        );
        setParents(parentBatches.filter(Boolean) as BatchInfo[]);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId]);

  if (loading) return <div className="page-center">Chargement…</div>;
  if (error)   return (
    <div className="page-center error-box">
      <p>❌ Lot introuvable ou erreur réseau</p>
      <p className="text-muted">{error}</p>
    </div>
  );
  if (!batch)  return null;

  return (
    <div className="page">
      {/* En-tête produit */}
      <div className="card product-header">
        <div className="product-badge">🌿 Produit vérifié sur VeChain</div>
        <h1 className="product-name">{batch.productType}</h1>

        <div className="product-meta">
          {batch.parcelId && (
            <div className="meta-item">
              <span className="meta-key">Parcelle</span>
              <span>{batch.parcelId}</span>
            </div>
          )}
          <div className="meta-item">
            <span className="meta-key">Date récolte</span>
            <span>{formatTimestamp(batch.harvestDate)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-key">Producteur</span>
            <code>{shortAddress(batch.creator)}</code>
          </div>
          <div className="meta-item">
            <span className="meta-key">ID lot</span>
            <code className="batch-id-display">{batchId}</code>
          </div>
        </div>

        <button className="btn btn-outline btn-sm" onClick={() => setShowQR(!showQR)}>
          {showQR ? "Masquer QR" : "📱 Afficher QR Code"}
        </button>
        {showQR && <QRCodeDisplay batchId={batchId!} />}
      </div>

      {/* Timeline */}
      <div className="card">
        <h2 className="section-title">Historique de traçabilité</h2>
        <Timeline history={Array.from(batch.history)} />
      </div>

      {/* Arbre de provenance */}
      {parents.length > 0 && (
        <div className="card">
          <h2 className="section-title">Provenance</h2>
          <div className="provenance-tree">
            <div className="prov-node prov-current">
              <span className="prov-dot current" />
              <strong>{batch.productType}</strong>
            </div>
            {parents.map((p) => (
              <div key={p.batchId} className="prov-branch">
                <div className="prov-node">
                  <span className="prov-dot parent" />
                  <Link to={`/batch/${p.batchId}`} className="prov-link">
                    {p.productType}
                  </Link>
                  <span className="text-muted">— {p.parcelId || shortAddress(p.creator)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="page-footer text-muted">
        Données stockées de façon immuable sur la blockchain VeChainThor.
        Aucun wallet requis pour consulter cette page.
      </div>
    </div>
  );
}
