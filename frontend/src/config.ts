import { ethers } from "ethers";

export const NODE_URL =
  import.meta.env.VITE_NODE_URL ?? "http://localhost:8669";

export const GENESIS =
  (import.meta.env.VITE_GENESIS ?? "solo") as "solo" | "test" | "main";

export const BATCH_REGISTRY_ADDRESS =
  import.meta.env.VITE_BATCH_REGISTRY_ADDRESS ?? "";

export const ROLE_MANAGER_ADDRESS =
  import.meta.env.VITE_ROLE_MANAGER_ADDRESS ?? "";

// Hashes keccak256 des noms de rôles — identiques aux constantes du contrat
export const ROLES = {
  ADMIN:       ethers.ZeroHash,
  PRODUCER:    ethers.id("PRODUCER_ROLE"),
  PROCESSOR:   ethers.id("PROCESSOR_ROLE"),
  LOGISTICIAN: ethers.id("LOGISTICIAN_ROLE"),
  DISTRIBUTOR: ethers.id("DISTRIBUTOR_ROLE"),
} as const;

export type RoleName = keyof typeof ROLES;

export const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN:       "Admin",
  PRODUCER:    "Producteur",
  PROCESSOR:   "Transformateur",
  LOGISTICIAN: "Logisticien",
  DISTRIBUTOR: "Distributeur",
};
