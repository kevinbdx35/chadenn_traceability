import React from "react";
import ReactDOM from "react-dom/client";
import { DAppKitProvider } from "@vechain/dapp-kit-react";
import App from "./App";
import "./App.css";
import { NODE_URL } from "./config";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {/* DAppKit v2 — "node" prend l'URL du nœud VeChain, le réseau est auto-détecté */}
    <DAppKitProvider
      node={NODE_URL}
      usePersistence
      logLevel="ERROR"
    >
      <App />
    </DAppKitProvider>
  </React.StrictMode>
);
