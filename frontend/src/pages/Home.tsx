import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "@vechain/dapp-kit-react";
import { useRoles } from "../hooks/useRoles";
import { ROLE_LABELS } from "../config";

const ROLE_ROUTES: Record<string, string> = {
  ADMIN:       "/admin",
  PRODUCER:    "/producer",
  PROCESSOR:   "/processor",
  LOGISTICIAN: "/logistician",
  DISTRIBUTOR: "/distributor",
};

const ROLE_DESC: Record<string, string> = {
  ADMIN:       "Gérez les rôles des acteurs et générez les QR codes.",
  PRODUCER:    "Créez et enregistrez vos lots de production.",
  PROCESSOR:   "Transformez, fusionnez ou divisez des lots.",
  LOGISTICIAN: "Enregistrez les checkpoints de transport.",
  DISTRIBUTOR: "Confirmez la réception en magasin.",
};

export default function Home() {
  const navigate        = useNavigate();
  const { account }     = useWallet();
  const { userRole, loading } = useRoles();
  const [searchId, setSearchId] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const id = searchId.trim();
    if (id) navigate(`/batch/${id}`);
  }

  return (
    <div className="page">
      {/* Hero */}
      <div className="hero card">
        <div className="hero-icon">🌿</div>
        <h1 className="hero-title">Chadenn</h1>
        <p className="hero-subtitle">
          Traçabilité alimentaire <em>du champ à l'assiette</em> sur VeChainThor
        </p>

        {/* Recherche par ID de lot */}
        <form className="search-form" onSubmit={handleSearch}>
          <input
            className="search-input"
            placeholder="Entrez un ID de lot (0x…) ou scannez un QR code"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            🔍 Consulter
          </button>
        </form>
      </div>

      {/* Espace acteur — affiché si wallet connecté */}
      {account && (
        <div className="card">
          <h2 className="section-title">Mon espace acteur</h2>
          {loading ? (
            <p className="text-muted">Détection du rôle…</p>
          ) : userRole ? (
            <div className="role-panel">
              <div className="role-info">
                <span className="role-badge-lg">{ROLE_LABELS[userRole]}</span>
                <p>{ROLE_DESC[userRole]}</p>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => navigate(ROLE_ROUTES[userRole])}
              >
                Accéder au dashboard →
              </button>
            </div>
          ) : (
            <div className="no-role">
              <p className="text-muted">
                Aucun rôle attribué à votre adresse. Contactez l'administrateur de la chaîne.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Comment ça marche */}
      <div className="card">
        <h2 className="section-title">Comment ça marche</h2>
        <div className="steps">
          {[
            { icon: "🌱", label: "Producteur", desc: "Crée un lot à la récolte" },
            { icon: "⚙️", label: "Transformateur", desc: "Transforme, fusionne ou divise" },
            { icon: "🚛", label: "Logisticien", desc: "Enregistre le transport" },
            { icon: "🏪", label: "Distributeur", desc: "Confirme la réception" },
            { icon: "📱", label: "Consommateur", desc: "Scanne le QR → historique complet" },
          ].map((step) => (
            <div key={step.label} className="step">
              <div className="step-icon">{step.icon}</div>
              <div className="step-label">{step.label}</div>
              <div className="step-desc">{step.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
