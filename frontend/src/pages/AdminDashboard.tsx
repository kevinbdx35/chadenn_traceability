import { useState } from "react";
import { useRoles } from "../hooks/useRoles";
import { useWallet } from "@vechain/dapp-kit-react";
import TxStatus from "../components/TxStatus";
import QRCodeDisplay from "../components/QRCodeDisplay";
import { GENESIS, ROLE_LABELS, type RoleName } from "../config";

const ACTOR_ROLES: RoleName[] = ["PRODUCER", "PROCESSOR", "LOGISTICIAN", "DISTRIBUTOR"];

export default function AdminDashboard() {
  const { grantActorRole, revokeActorRole } = useRoles();
  const { account } = useWallet();

  const [grantForm, setGrantForm] = useState({ role: "PRODUCER" as RoleName, address: "" });
  const [revokeForm, setRevokeForm] = useState({ role: "PRODUCER" as RoleName, address: "" });
  const [qrBatchId, setQrBatchId]   = useState("");

  const [grantTx,  setGrantTx]  = useState<string | null>(null);
  const [revokeTx, setRevokeTx] = useState<string | null>(null);
  const [grantErr, setGrantErr] = useState<string | null>(null);
  const [revokeErr,setRevokeErr]= useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!account) return (
    <div className="page page-center">
      <div className="card"><p>Connectez votre wallet admin VeWorld.</p></div>
    </div>
  );

  async function handleGrant(e: React.FormEvent) {
    e.preventDefault();
    setGrantErr(null); setGrantTx(null); setBusy(true);
    try {
      const tx = await grantActorRole(grantForm.role, grantForm.address);
      setGrantTx(tx);
      setGrantForm({ ...grantForm, address: "" });
    } catch (err: unknown) {
      setGrantErr(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(e: React.FormEvent) {
    e.preventDefault();
    setRevokeErr(null); setRevokeTx(null); setBusy(true);
    try {
      const tx = await revokeActorRole(revokeForm.role, revokeForm.address);
      setRevokeTx(tx);
      setRevokeForm({ ...revokeForm, address: "" });
    } catch (err: unknown) {
      setRevokeErr(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      {/* Attribution de rôle */}
      <div className="card">
        <h1 className="page-title">🔑 Dashboard Admin</h1>

        <h2 className="section-title">Attribuer un rôle</h2>
        <form className="form" onSubmit={handleGrant}>
          <div className="form-row">
            <div className="form-group">
              <label>Rôle</label>
              <select
                value={grantForm.role}
                onChange={(e) => setGrantForm({ ...grantForm, role: e.target.value as RoleName })}
                className="select"
              >
                {ACTOR_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label>Adresse *</label>
              <input
                placeholder="0x..."
                value={grantForm.address}
                onChange={(e) => setGrantForm({ ...grantForm, address: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Attribuer
            </button>
          </div>
        </form>
        <TxStatus txid={grantTx} error={grantErr} network={GENESIS} />
      </div>

      {/* Révocation de rôle */}
      <div className="card">
        <h2 className="section-title">Révoquer un rôle</h2>
        <form className="form" onSubmit={handleRevoke}>
          <div className="form-row">
            <div className="form-group">
              <label>Rôle</label>
              <select
                value={revokeForm.role}
                onChange={(e) => setRevokeForm({ ...revokeForm, role: e.target.value as RoleName })}
                className="select"
              >
                {ACTOR_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label>Adresse *</label>
              <input
                placeholder="0x..."
                value={revokeForm.address}
                onChange={(e) => setRevokeForm({ ...revokeForm, address: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-danger" type="submit" disabled={busy}>
              Révoquer
            </button>
          </div>
        </form>
        <TxStatus txid={revokeTx} error={revokeErr} network={GENESIS} />
      </div>

      {/* Génération QR code */}
      <div className="card">
        <h2 className="section-title">Générer un QR code</h2>
        <p className="text-muted">Entrez l'ID d'un lot pour générer son QR code.</p>
        <div className="form-row">
          <input
            placeholder="0xabc..."
            value={qrBatchId}
            onChange={(e) => setQrBatchId(e.target.value)}
            className="flex-1"
          />
        </div>
        {qrBatchId.startsWith("0x") && qrBatchId.length > 10 && (
          <QRCodeDisplay batchId={qrBatchId} size={220} />
        )}
      </div>
    </div>
  );
}
