import { Link, useNavigate } from "react-router-dom";
import { useWallet, WalletButton } from "@vechain/dapp-kit-react";
import { useDevSigner } from "../hooks/useDevSigner";
import { shortAddress } from "../utils/helpers";
import { useRoles } from "../hooks/useRoles";
import { ROLE_LABELS } from "../config";

export default function Navbar() {
  const devSigner    = useDevSigner();
  const { account: dappKitAccount } = useWallet();
  const account      = devSigner?.account ?? dappKitAccount;
  const { userRole } = useRoles();
  const navigate     = useNavigate();
  const isDevMode    = !!devSigner;

  const dashboardRoute: Record<string, string> = {
    PRODUCER:    "/producer",
    PROCESSOR:   "/processor",
    LOGISTICIAN: "/logistician",
    DISTRIBUTOR: "/distributor",
    ADMIN:       "/admin",
  };

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        🌿 Chadenn
      </Link>

      <div className="nav-links">
        <Link to="/" className="nav-link">Accueil</Link>
        {userRole && dashboardRoute[userRole] && (
          <button
            className="nav-link btn-link"
            onClick={() => navigate(dashboardRoute[userRole!])}
          >
            {ROLE_LABELS[userRole]} →
          </button>
        )}
      </div>

      <div className="nav-wallet">
        {isDevMode && (
          <span className="dev-badge" title="Mode développement — clé privée locale">
            DEV
          </span>
        )}
        {account && userRole && (
          <span className="role-badge">{ROLE_LABELS[userRole]}</span>
        )}
        {account && (
          <span className="address-chip">{shortAddress(account)}</span>
        )}
        {!isDevMode && <WalletButton />}
      </div>
    </nav>
  );
}
